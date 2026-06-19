import crypto from 'crypto'
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Stripe from 'stripe'
import razorpay from 'razorpay'
import { log } from 'console';

const currency = 'inr'
const deliveryCharge=10

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const razorpayInstance = new razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
})

const placeOrder = async (req, res) => {
    try {
        const { userId, items, amount, address, paymentMethod } = req.body;

        const orderData = {
            userId,
            items,
            address,
            amount,
            paymentMethod: paymentMethod || "COD",
            payment: false,
            date: Date.now()
        }
        const newOrder = new orderModel(orderData)
        await newOrder.save()


        await userModel.findByIdAndUpdate(userId, { cartData: {} })

        res.json({success:true,Message:'Order Placed'})
        
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
        
    }

}


const placeOrderStripe = async (req, res) => {
    try {
        const { userId, items, amount, address, paymentMethod } = req.body
        const { origin } = req.headers;
          const orderData = {
            userId,
            items,
            address,
            amount,
            paymentMethod:"Stripe",
            payment: false,
            date: Date.now()
        }
           const newOrder = new orderModel(orderData)
            await newOrder.save()
        
        const line_items = items.map((item) => ({
            price_data: {
                currency: currency,
                product_data: {
                    name:item.name
                },
                unit_amount:item.price*100
            },
            quantity:item.quantity
        })) 
        line_items.push({
            price_data: {
                currency: currency,
                product_data: {
                    name: 'Delivery Charge'
                },
                unit_amount:deliveryCharge * 100
            },
            quantity:1
        })
        const session = await stripe.checkout.sessions.create({
            success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
            line_items,
            mode:'payment',
        })
        res.json({ success: true, session_url: session.url });
        
    } catch (error) {
         console.log(error)
        res.json({success:false,message:error.message})     
    }
    
}


const verifyStripe = async (req, res) => {
    const { orderId, success, userId } = req.body
    try {
        if (success === true || success === 'true') {
            await orderModel.findByIdAndUpdate(orderId, { payment: true })
            if (userId) {
                await userModel.findByIdAndUpdate(userId, { cartData: {} })
            }
            return res.json({ success: true })
        }

        await orderModel.findByIdAndDelete(orderId)
        return res.json({ success: false })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}


const placeOrderRazorpay = async (req, res) => {
   
    try { 
         const { userId, items, amount, address } = req.body
          const orderData = {
            userId,
            items,
            address,
            amount,
            paymentMethod:"Razorpay",
            payment: false,
            date: Date.now()
        }
        const newOrder = new orderModel(orderData)
        await newOrder.save()

        const options = {
            amount: amount * 100,
            currency: currency.toUpperCase(),
            receipt:newOrder._id.toString()
        }
        await razorpayInstance.orders.create(options, (error, order) => {
            if (error) {
                console.log(error)
                return res.json({success:false,message:error})  
            }
            res.json({success:true,order,key:process.env.RAZORPAY_KEY_ID,orderId:newOrder._id})
        })

        
    } catch (error) {
         console.log(error)
        res.json({ success: false, message: error.message }) 
    }
}

const verifyRazorpay = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            orderId,
            userId
        } = req.body

        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest('hex')

        if (expectedSignature !== razorpay_signature) {
            await orderModel.findByIdAndDelete(orderId)
            return res.json({ success: false, message: 'Payment verification failed' })
        }

        await orderModel.findByIdAndUpdate(orderId, {
            payment: true,
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
            razorpaySignature: razorpay_signature
        })

        if (userId) {
            await userModel.findByIdAndUpdate(userId, { cartData: {} })
        }

        return res.json({ success: true })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}
const verfiyRazorpay = async (req, res) => {
    try {
        const { userId, razorpay_order_id } = req.body
        const orderInfo = await razorpayInstance.orders.fetch(razorpay_order_id)
       if (orderInfo.status==='paid') {
           await orderModel.findByIdAndUpdate(orderInfo.receipt, { payment: true });
           await userModel.findByIdAndUpdate(userId, { cartData: {} })
           res.json({success:true,message:"Payment Successful"})    
       } else {
           res.json({success:false,message:"payment Failed"})
       }
        
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
        
    }
}

 
const allOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({})
        res.json({success:true,orders})
        
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
        
    }


}


const userOrders = async (req, res) => {
    try {
        
        const { userId } = req.body
        const orders = await orderModel.find({ userId })
        res.json({success:true,orders})
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}

const updateStatus = async (req, res) => {
    try {
        const { orderId, status } = req.body

        await orderModel.findByIdAndUpdate(orderId, { status })
        res.json({success:true,message:'status Updated'})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
    

}
export {verfiyRazorpay,verifyStripe ,placeOrder,placeOrderStripe,placeOrderRazorpay,verifyRazorpay,allOrders,userOrders,updateStatus}