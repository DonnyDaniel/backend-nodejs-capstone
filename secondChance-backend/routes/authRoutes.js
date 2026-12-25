/*jshint esversion: 8 */
const express = require('express');
const bcryptjs = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const pino = require('pino');
const { body, validationResult } = require('express-validator');
const connectToDatabase = require('../models/db');

const router = express.Router();
const logger = pino();

dotenv.config();
const JWT_SECRET = process.env.JWT_SECRET || 'jwtsecret';

// Register a new user
router.post('/register', async (req, res) => {
    try {
        const db = await connectToDatabase();
        const collection = db.collection('users');

        const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const existingEmail = await collection.findOne({ email });
        if (existingEmail) {
            logger.error('Email id already exists');
            return res.status(400).json({ error: 'Email id already exists' });
        }

        const salt = await bcryptjs.genSalt(10);
        const hash = await bcryptjs.hash(password, salt);

        const newUser = await collection.insertOne({
            email,
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            password: hash,
            createdAt: new Date(),
        });

        const payload = {
            user: {
                id: newUser.insertedId.toString(),
            },
        };

        const authtoken = jwt.sign(payload, JWT_SECRET);
        logger.info('User registered successfully');

        return res.status(200).json({ authtoken, email });
    } catch (e) {
        logger.error(e);
        return res.status(500).send('Internal server error');
    }
});

// Login a user
router.post('/login', async (req, res) => {
    try {
        const db = await connectToDatabase();
        const collection = db.collection('users');

        const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const theUser = await collection.findOne({ email });
        if (!theUser) {
            logger.error('User not found');
            return res.status(404).json({ error: 'User not found' });
        }

        const result = await bcryptjs.compare(password, theUser.password);
        if (!result) {
            logger.error('Passwords do not match');
            return res.status(404).json({ error: 'Wrong password' });
        }

        const userName = theUser.firstName;
        const userEmail = theUser.email;

        const payload = {
            user: {
                id: theUser._id.toString(),
            },
        };

        const authtoken = jwt.sign(payload, JWT_SECRET);
        logger.info('User logged in successfully');

        return res.status(200).json({ authtoken, userName, userEmail });
    } catch (e) {
        logger.error(e);
        return res.status(500).send('Internal server error');
    }
});

// Update user profile
router.put(
    '/update',
    [
        body('firstName').optional().isString().trim().notEmpty(),
        body('lastName').optional().isString().trim().notEmpty(),
        body('name').optional().isString().trim().notEmpty(),
    ],
    async (req, res) => {
        // Task 2: Validate input using validationResult
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            logger.error({ errors: errors.array() }, 'Errores de validación en la solicitud de actualización');
            return res.status(400).json({ errors: errors.array() });
        }

        try {
            // Task 3: Check if email is present in headers
            const email = req.headers.email;
            if (!email) {
                logger.error('Correo electrónico no encontrado en los encabezados de la solicitud');
                return res.status(400).json({
                    error: 'Correo electrónico no encontrado en los encabezados de la solicitud',
                });
            }

            // Task 4: Connect to MongoDB and access users collection
            const db = await connectToDatabase();
            const collection = db.collection('users');

            // Task 5: Find user credentials in database
            const existingUser = await collection.findOne({ email });
            if (!existingUser) {
                logger.error('Usuario no encontrado');
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            const updateFields = {
                updatedAt: new Date(),
            };

            if (req.body.firstName) {
                updateFields.firstName = req.body.firstName;
            } else if (req.body.name) {
                updateFields.firstName = req.body.name;
            }

            if (req.body.lastName) {
                updateFields.lastName = req.body.lastName;
            }

            // Task 6: Update user credentials in database
            const updatedUser = await collection.findOneAndUpdate(
                { email },
                { $set: updateFields },
                { returnDocument: 'after' }
            );

            if (!updatedUser) {
                logger.error('Usuario no encontrado al actualizar');
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            // Task 7: Create JWT authentication with user._id as payload
            const payload = {
                user: {
                    id: updatedUser._id.toString(),
                },
            };

            const authtoken = jwt.sign(payload, JWT_SECRET);
            logger.info('Usuario actualizado con éxito');

            return res.status(200).json({ authtoken });
        } catch (error) {
            logger.error(error);
            return res.status(500).send('Error interno del servidor');
        }
    }
);

module.exports = router;
