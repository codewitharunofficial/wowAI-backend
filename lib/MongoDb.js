import mongoose from "mongoose";
import "dotenv/config";

const URI = process.env.MONGO_DB_URL;

export default async function connectToDB() {
    try {
        const conn = await mongoose.connect(URI, { ssl: true, });
        console.log(conn.connection.host);
        console.log("Connected To DB");
    } catch (error) {
        console.log(error);
    }
}