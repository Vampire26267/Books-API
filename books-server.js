const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// mongodb - default local setup
const MONGO_URL = "mongodb://localhost:27017";
const DB_NAME   = "booksdb";

var books;

MongoClient.connect(MONGO_URL)
  .then(function(client) {
    console.log("connected to mongodb");
    books = client.db(DB_NAME).collection("books");

    app.listen(4000, function() {
      console.log("books api running on http://localhost:4000");
    });
  })
  .catch(function(err) {
    console.log("connection failed:", err.message);
    process.exit(1);
  });

  // GET /books  -  return all books, newest first

app.get("/books", async function(req, res) {
  try {
    var all = await books.find({}).sort({ created_at: -1 }).toArray();

    var result = all.map(function(b) {
      return Object.assign({}, b, { id: b._id.toString() });
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "could not fetch books" });
  }
});

// GET /books/:id  -  return a single book
app.get("/books/:id", async function(req, res) {
  try {
    var book = await books.findOne({ _id: new ObjectId(req.params.id) });

    if (!book) {
      return res.status(404).json({ error: "book not found" });
    }

    res.json(Object.assign({}, book, { id: book._id.toString() }));
  } catch (err) {
    res.status(500).json({ error: "invalid id or db error" });
  }
});

// POST /books  -  add a new book
app.post("/books", async function(req, res) {
  try {
    var title  = req.body.title;
    var author = req.body.author;
    var year   = req.body.year;

    // validation - all three fields are required
    if (!title || title.trim() === "") {
      return res.status(400).json({ error: "title is required" });
    }
    if (!author || author.trim() === "") {
      return res.status(400).json({ error: "author is required" });
    }
    if (!year) {
      return res.status(400).json({ error: "year is required" });
    }

    var yearNum = parseInt(year);
    if (isNaN(yearNum) || yearNum < 1 || yearNum > new Date().getFullYear()) {
      return res.status(400).json({ error: "year must be a valid number" });
    }

    var doc = {
      title:      title.trim(),
      author:     author.trim(),
      year:       yearNum,
      created_at: new Date()
    };

    var result = await books.insertOne(doc);
    var saved  = await books.findOne({ _id: result.insertedId });

    res.status(201).json(Object.assign({}, saved, { id: saved._id.toString() }));
  } catch (err) {
    res.status(500).json({ error: "could not save book" });
  }
});

// PUT /books/:id  -  update an existing book

app.put("/books/:id", async function(req, res) {
  try {
    var id     = req.params.id;
    var title  = req.body.title;
    var author = req.body.author;
    var year   = req.body.year;

    // validation
    if (!title || title.trim() === "") {
      return res.status(400).json({ error: "title is required" });
    }
    if (!author || author.trim() === "") {
      return res.status(400).json({ error: "author is required" });
    }
    if (!year) {
      return res.status(400).json({ error: "year is required" });
    }

    var yearNum = parseInt(year);
    if (isNaN(yearNum) || yearNum < 1 || yearNum > new Date().getFullYear()) {
      return res.status(400).json({ error: "year must be a valid number" });
    }

    // check if book exists first
    var existing = await books.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return res.status(404).json({ error: "book not found" });
    }

    var updates = {
      title:      title.trim(),
      author:     author.trim(),
      year:       yearNum,
      updated_at: new Date()
    };

    await books.updateOne({ _id: new ObjectId(id) }, { $set: updates });

    var updated = await books.findOne({ _id: new ObjectId(id) });
    res.json(Object.assign({}, updated, { id: updated._id.toString() }));
  } catch (err) {
    res.status(500).json({ error: "update failed" });
  }
});

// DELETE /books/:id  -  remove a book

app.delete("/books/:id", async function(req, res) {
  try {
    var id = req.params.id;

    var existing = await books.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return res.status(404).json({ error: "book not found" });
    }

    await books.deleteOne({ _id: new ObjectId(id) });
    res.json({ message: "book deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "delete failed" });
  }
});

// catch anything else
app.use(function(req, res) {
  res.status(404).json({ error: "route not found" });
});