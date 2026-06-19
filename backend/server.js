import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import dns from "dns";
import connectDB from './config/mongodb.js';
import connectCloudinary from './config/cloudinary.js';
import userRouter from './rotues/userRoute.js';
import productRouter from './rotues/productRoute.js';
import cartRouter from './rotues/cartRoute.js';
import orderRouter from './rotues/orderRoute.js';

dns.setServers(["1.1.1.1","8.8.8.8"])
const app = express()
const port = process.env.PORT || 4000

dns.setDefaultResultOrder('ipv4first');
connectDB()
try {
    connectCloudinary();
} catch (error) {
    console.error('Cloudinary setup warning:', error.message);
}

app.use(express.json())
app.use(cors()) 


app.use('/api/user', userRouter)
app.use('/api/product',productRouter)
app.use('/api/cart', cartRouter)
app.use('/api/order',orderRouter)

app.get('/', (req, res) => {
    res.send('API Working')
})
app.listen(port,()=>console.log('server started on PORT:'+port))

