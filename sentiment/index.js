require('dotenv').config();
const express = require('express');
const axios = require('axios');
const logger = require('./logger');
const expressPino = require('express-pino-logger');

// Task 1: Import the Natural library
const natural = require("natural");

// Task 2: Initialize the Express server
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(expressPino({ logger }));

// Task 3: Create a POST /sentiment endpoint
app.post('/sentiment', async (req, res) => {
    // Task 4: Extract the sentence parameter (body first, query fallback)
    const { sentence } = req.body && req.body.sentence ? req.body : req.query;

    if (!sentence) {
        logger.error('No sentence provided');
        return res.status(400).json({ error: 'No sentence provided' });
    }

    // Initialize the sentiment analyzer with the Natural library's PorterStemmer and English language
    const Analyzer = natural.SentimentAnalyzer;
    const stemmer = natural.PorterStemmer;
    const analyzer = new Analyzer("English", stemmer, "senticon");

    try {
        const analysisResult = analyzer.getSentiment(sentence.split(' '));

        // Task 5: Map score to 'negative', 'neutral', or 'positive'
        let sentiment = 'neutral';
        if (analysisResult < 0) {
            sentiment = 'negative';
        } else if (analysisResult > 0.33) {
            sentiment = 'positive';
        }

        // Task 6: Implement success return state
        logger.info(`Sentiment analysis result: ${analysisResult}`);
        res.status(200).json({ sentimentScore: analysisResult, sentiment: sentiment });
    } catch (error) {
        // Task 7: Implement error return state
        logger.error(`Error performing sentiment analysis: ${error}`);
        res.status(500).json({ message: 'Error performing sentiment analysis' });
    }
});

app.listen(port, () => {
    logger.info(`Server running on port ${port}`);
});
