const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const connectToDatabase = require('../models/db');
const logger = require('../logger');

// Define the upload directory path
const directoryPath = 'public/images';

// Set up storage for uploaded files
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, directoryPath); // Specify the upload directory
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname); // Use the original file name
  },
});

const upload = multer({ storage: storage });


// Get all secondChanceItems
router.get('/', async (req, res, next) => {
    logger.info('/ called');
    try {
        // Step 2: task 1 - Recuperar conexión a MongoDB
        const db = await connectToDatabase();

        // Step 2: task 2 - Recuperar colección secondChanceItems
        const collection = db.collection("secondChanceItems");

        // Step 2: task 3 - Obtener todos los documentos como arreglo JSON
        const secondChanceItems = await collection.find({}).toArray();

        // Step 2: task 4 - Devolver el arreglo en la respuesta
        res.json(secondChanceItems);
    } catch (e) {
        logger.error('oops something went wrong', e);
        next(e);
    }
});


// Add a new item
router.post('/', upload.single('file'), async (req, res, next) => {
    try {
        // Tarea 1: Recuperar conexión a la base de datos
        const db = await connectToDatabase();

        // Tarea 2: Recuperar colección secondChanceItems
        const collection = db.collection("secondChanceItems");

        // Tarea 3: Crear nuevo artículo a partir del cuerpo de la solicitud
        let secondChanceItem = req.body;

        // Tarea 4: Obtener el último id, incrementarlo en 1 y asignarlo
        const lastItemQuery = await collection.find().sort({ 'id': -1 }).limit(1);
        await lastItemQuery.forEach((item) => {
            secondChanceItem.id = (parseInt(item.id, 10) + 1).toString();
        });
        if (!secondChanceItem.id) {
            secondChanceItem.id = "1";
        }

        // Tarea 5: Establecer la fecha actual en el nuevo artículo
        const date_added = Math.floor(new Date().getTime() / 1000);
        secondChanceItem.date_added = date_added;

        // Guardar ruta de imagen si se subió archivo con Multer
        if (req.file) {
            secondChanceItem.image = `/images/${req.file.filename}`;
        }

        // Tarea 6: Añadir el artículo a la base de datos
        const insertResult = await collection.insertOne(secondChanceItem);
        secondChanceItem._id = insertResult.insertedId;

        res.status(201).json(secondChanceItem);
    } catch (e) {
        next(e);
    }
});


// Get a single secondChanceItem by ID
router.get('/:id', async (req, res, next) => {
    try {
        // Tarea 1: Recuperar conexión a la base de datos
        const db = await connectToDatabase();

        // Tarea 2: Recuperar colección secondChanceItems
        const collection = db.collection("secondChanceItems");

        const id = req.params.id;

        // Tarea 3: Buscar el artículo por su campo id
        const secondChanceItem = await collection.findOne({ id: id });

        // Tarea 4: Devolver JSON o 404 si no existe
        if (!secondChanceItem) {
            return res.status(404).send("secondChanceItem not found");
        }

        res.json(secondChanceItem);
    } catch (e) {
        next(e);
    }
});


// Update and existing item
router.put('/:id', async (req, res, next) => {
    try {
        // Tarea 1: Recuperar conexión a la base de datos
        const db = await connectToDatabase();

        // Tarea 2: Recuperar colección secondChanceItems
        const collection = db.collection("secondChanceItems");

        const id = req.params.id;

        // Tarea 3: Verificar si el artículo existe
        const secondChanceItem = await collection.findOne({ id });

        if (!secondChanceItem) {
            logger.error('secondChanceItem not found');
            return res.status(404).json({ error: "secondChanceItem not found" });
        }

        // Tarea 4: Actualizar los campos solicitados
        secondChanceItem.category = req.body.category;
        secondChanceItem.condition = req.body.condition;
        secondChanceItem.age_days = req.body.age_days;
        secondChanceItem.description = req.body.description;
        secondChanceItem.age_years = Number((secondChanceItem.age_days / 365).toFixed(1));
        secondChanceItem.updatedAt = new Date();

        const updatepreloveItem = await collection.findOneAndUpdate(
            { id },
            { $set: secondChanceItem },
            { returnDocument: 'after' }
        );

        // Tarea 5: Enviar confirmación
        if (updatepreloveItem) {
            res.json({ "uploaded": "success" });
        } else {
            res.json({ "uploaded": "failed" });
        }
    } catch (e) {
        next(e);
    }
});


// Delete an existing item
router.delete('/:id', async (req, res, next) => {
    try {
        // Tarea 1: Recuperar conexión a la base de datos
        const db = await connectToDatabase();

        // Tarea 2: Recuperar colección secondChanceItems
        const collection = db.collection("secondChanceItems");

        const id = req.params.id;

        // Tarea 3: Buscar el artículo por ID y devolver 404 si no existe
        const secondChanceItem = await collection.findOne({ id });

        if (!secondChanceItem) {
            logger.error('secondChanceItem not found');
            return res.status(404).json({ error: "secondChanceItem not found" });
        }

        // Tarea 4: Eliminar el artículo y confirmar
        await collection.deleteOne({ id });
        res.json({ "deleted": "success" });
    } catch (e) {
        next(e);
    }
});


module.exports = router;
