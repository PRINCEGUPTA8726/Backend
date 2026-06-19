import mongoose from "mongoose";
const connectDB = async (params) => {
    mongoose.connection.on('connected', () => {
        console.log("DB Connected");
    })
    await mongoose.connect(`${process.env.MONGODB_URI}/college`)

}
export default connectDB;
