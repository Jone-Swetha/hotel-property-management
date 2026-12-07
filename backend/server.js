
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
dotenv.config();
const db = require("./config/db");


const app = express();

app.use(cors());
app.use(express.json());

// Test API
app.get("/", (req, res) => {
    res.send("Hotel Property Backend is Running!");
});

app.get("/api/hotels", async (req, res) => {
    try {
        const [hotels] = await db.promise().query(
            "SELECT * FROM hotels ORDER BY id DESC"
        );

        res.status(200).json(hotels);

    } catch (error) {
        console.error("Error fetching hotels:", error.message);

        res.status(500).json({
            message: "Failed to fetch hotels."
        });
    }
});


app.get("/api/hotels/:id", async (req, res) => {
    try {
        const hotelId = req.params.id;

        // Get hotel details
        const [hotels] = await db.promise().query(
            "SELECT * FROM hotels WHERE id = ?",
            [hotelId]
        );

        if (hotels.length === 0) {
            return res.status(404).json({
                message: "Hotel not found."
            });
        }

        // Get rooms belonging to this hotel
        const [rooms] = await db.promise().query(
            "SELECT * FROM rooms WHERE hotel_id = ?",
            [hotelId]
        );

        // Format room data for React
        const roomDetails = rooms.map((room) => ({
            id: room.id,
            name: room.name,
            numberOfRooms: room.number_of_rooms,
            maxGuests: room.max_guests,
            rateType: room.rate_type,
            rate: room.rate,
            extraAdultRate: room.extra_adult_rate ?? "",
            roomNumbers: room.room_numbers ?? ""
        }));

        res.status(200).json({
            hotelDetails: hotels[0],
            roomDetails: roomDetails
        });

    } catch (error) {
        console.error("Error fetching hotel:", error.message);

        res.status(500).json({
            message: "Failed to fetch hotel details."
        });
    }
});


app.put("/api/hotels/:id", async (req, res) => {
    const hotelId = req.params.id;
    const { hotelDetails, roomDetails } = req.body;

    if (
        !Number.isInteger(Number(hotelId)) ||
        Number(hotelId) < 1 ||
        !hotelDetails ||
        !hotelDetails.name ||
        !Array.isArray(roomDetails) ||
        roomDetails.length === 0
    ) {
        return res.status(400).json({
            message: "Please provide valid hotel and room details."
        });
    }

    let connection;

    try {
        connection = await db.promise().getConnection();

        await connection.beginTransaction();

        // Check whether the hotel exists
        const [existingHotels] = await connection.execute(
            "SELECT id FROM hotels WHERE id = ?",
            [hotelId]
        );

        if (existingHotels.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Hotel not found."
            });
        }

        // Update hotel details
        const hotelQuery = `
      UPDATE hotels SET
        property = ?,
        name = ?,
        country = ?,
        address = ?,
        city = ?,
        state = ?,
        currency = ?,
        timezone = ?,
        mobile = ?,
        email = ?,
        pincode = ?,
        website = ?
      WHERE id = ?
    `;

        const hotelValues = [
            hotelDetails.property,
            hotelDetails.name,
            hotelDetails.country,
            hotelDetails.address,
            hotelDetails.city,
            hotelDetails.state,
            hotelDetails.currency,
            hotelDetails.timezone,
            hotelDetails.mobile,
            hotelDetails.email,
            hotelDetails.pincode,
            hotelDetails.website,
            hotelId
        ];

        await connection.execute(hotelQuery, hotelValues);

        // Remove the hotel's old room records
        await connection.execute(
            "DELETE FROM rooms WHERE hotel_id = ?",
            [hotelId]
        );

        // Insert the updated room records
        const roomQuery = `
      INSERT INTO rooms
      (hotel_id, name, number_of_rooms, max_guests,
       rate_type, rate, extra_adult_rate, room_numbers)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

        for (const room of roomDetails) {
            const numberOfRooms = Number(room.numberOfRooms);
            const maxGuests = Number(room.maxGuests);
            const rate = Number(room.rate);
            const extraAdultRate =
                room.extraAdultRate === "" ||
                    room.extraAdultRate == null
                    ? null
                    : Number(room.extraAdultRate);

            if (
                !room.name ||
                !Number.isInteger(numberOfRooms) ||
                numberOfRooms < 1 ||
                !Number.isInteger(maxGuests) ||
                maxGuests < 1 ||
                room.rate === "" ||
                !Number.isFinite(rate) ||
                rate < 0 ||
                (extraAdultRate !== null &&
                    (!Number.isFinite(extraAdultRate) || extraAdultRate < 0))
            ) {
                throw new Error("Please enter valid details for every room.");
            }

            await connection.execute(roomQuery, [
                hotelId,
                room.name,
                numberOfRooms,
                maxGuests,
                room.rateType,
                rate,
                extraAdultRate,
                room.roomNumbers
            ]);
        }

        await connection.commit();

        res.status(200).json({
            message: "Hotel details updated successfully!",
            hotelId: hotelId
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Error updating hotel:", error.message);

        res.status(500).json({
            message: error.message || "Failed to update hotel details."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});



// SAVE HOTEL AND ROOM DETAILS
app.post("/api/hotels", async (req, res) => {
    const {
        hotelDetails,
        roomDetails
    } = req.body;

    // Validate request
    if (
        !hotelDetails ||
        !hotelDetails.name ||
        !Array.isArray(roomDetails) ||
        roomDetails.length === 0
    ) {
        return res.status(400).json({
            message: "Hotel name and at least one room are required."
        });
    }

    const connection = await db.promise().getConnection();

    try {
        await connection.beginTransaction();

        // Insert hotel
        const hotelQuery = `
      INSERT INTO hotels (
        property,
        name,
        country,
        address,
        city,
        state,
        currency,
        timezone,
        mobile,
        email,
        pincode,
        website
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

        const hotelValues = [
            hotelDetails.property || null,
            hotelDetails.name,
            hotelDetails.country || null,
            hotelDetails.address || null,
            hotelDetails.city || null,
            hotelDetails.state || null,
            hotelDetails.currency || null,
            hotelDetails.timezone || null,
            hotelDetails.mobile || null,
            hotelDetails.email || null,
            hotelDetails.pincode || null,
            hotelDetails.website || null
        ];

        const [hotelResult] = await connection.execute(
            hotelQuery,
            hotelValues
        );

        const hotelId = hotelResult.insertId;

        // Insert all rooms
        const roomQuery = `
      INSERT INTO rooms (
        hotel_id,
        name,
        number_of_rooms,
        max_guests,
        rate_type,
        rate,
        extra_adult_rate,
        room_numbers
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

        for (const room of roomDetails) {

            if (
                !room.name ||
                !Number.isInteger(Number(room.numberOfRooms)) ||
                Number(room.numberOfRooms) < 1 ||
                !Number.isInteger(Number(room.maxGuests)) ||
                Number(room.maxGuests) < 1 ||
                room.rate === "" ||
                !Number.isFinite(Number(room.rate)) ||
                Number(room.rate) < 0
            ) {
                throw new Error("Please enter valid details for every room.");
            }

            const roomValues = [
                hotelId,
                room.name,
                Number(room.numberOfRooms),
                Number(room.maxGuests),
                room.rateType || null,
                Number(room.rate),
                room.extraAdultRate === ""
                    ? null
                    : Number(room.extraAdultRate),
                room.roomNumbers || null
            ];

            await connection.execute(roomQuery, roomValues);
        }

        await connection.commit();

        res.status(201).json({
            message: "Hotel and room details saved successfully!",
            hotelId: hotelId
        });

    } catch (error) {

        await connection.rollback();

        console.error("Save Error:", error.message);

        res.status(500).json({
            message: error.message || "Failed to save hotel details."
        });

    } finally {
        connection.release();
    }
});

// DELETE HOTEL
app.delete("/api/hotels/:id", async (req, res) => {
    const hotelId = req.params.id;

    if (!Number.isInteger(Number(hotelId)) || Number(hotelId) < 1) {
        return res.status(400).json({
            message: "Invalid hotel ID."
        });
    }

    try {
        const [result] = await db.promise().execute(
            "DELETE FROM hotels WHERE id = ?",
            [hotelId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Hotel not found."
            });
        }

        res.status(200).json({
            message: "Hotel deleted successfully!"
        });

    } catch (error) {
        console.error("Delete error:", error.message);

        res.status(500).json({
            message: "Failed to delete hotel."
        });
    }
});


// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
