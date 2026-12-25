const express = require('express');
const router = express.Router();
const connectToDatabase = require('../models/db');

// Search for secondChanceItems
router.get('/', async (req, res, next) => {
    try {
        // Task 1: Connect to MongoDB using connectToDatabase()
        const db = await connectToDatabase();

        const collection = db.collection("secondChanceItems");

        // Initialize the query object
        let query = {};

        // Task 2: Add the name filter if the name parameter is not empty
        if (req.query.name && req.query.name.trim() !== '') {
            query.name = { $regex: req.query.name.trim(), $options: "i" };
        }

        // Task 3: Add category, condition, and age_years filters
        if (req.query.category) {
            query.category = req.query.category;
        }
        if (req.query.condition) {
            query.condition = req.query.condition;
        }
        if (req.query.age_years) {
            const maxAge = parseInt(req.query.age_years, 10);
            if (!Number.isNaN(maxAge)) {
                query.age_years = { $lte: maxAge };
            }
        }

        // Task 4: Fetch filtered items and return JSON
        const items = await collection.find(query).toArray();

        res.json(items);
    } catch (e) {
        next(e);
    }
});

module.exports = router;
