import React, { useContext, useEffect } from 'react'
import { ShopContext } from '../context/ShopContext'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'

const Verify = () => {
    const { navigate, token, setCartItems, backendUrl } = useContext(ShopContext)
    const [searchParams] = useSearchParams()
    const successParam = searchParams.get('success')
    const orderId = searchParams.get('orderId')
    const success = successParam === 'true' || successParam === '1'

    useEffect(() => {
        const verifyPayment = async () => {
            if (!token || !orderId) {
                return
            }

            try {
                const response = await axios.post(
                    `${backendUrl}/api/order/verifyStripe`,
                    { success, orderId },
                    { headers: { token } }
                )

                if (response.data.success) {
                    setCartItems({})
                    navigate('/orders')
                } else {
                    navigate('/cart')
                }
            } catch (error) {
                console.error(error)
                toast.error(error?.response?.data?.message || error.message || 'Payment verification failed')
            }
        }

        verifyPayment()
    }, [token, orderId, success, backendUrl, navigate, setCartItems])

    return <div />
}

export default Verify
