const express = require('express');
const cors = require('cors');
const { Client, Environment } = require('square');

const app = express();
app.use(cors());
app.use(express.json());

// Get credentials from environment variables (set in Render)
const accessToken = process.env.SQUARE_ACCESS_TOKEN;
const locationId = process.env.SQUARE_LOCATION_ID;
const environment = process.env.SQUARE_ENVIRONMENT === 'production' 
    ? Environment.Production 
    : Environment.Sandbox;

const squareClient = new Client({
    accessToken: accessToken,
    environment: environment
});

app.post('/api/process-payment', async (req, res) => {
    const { sourceId, amount, currency, idempotencyKey, orderItems } = req.body;
    
    console.log(`Processing payment: $${amount/100} for ${orderItems.length} items`);
    
    try {
        const response = await squareClient.paymentsApi.createPayment({
            sourceId: sourceId,
            idempotencyKey: idempotencyKey,
            amountMoney: {
                amount: BigInt(amount),
                currency: currency
            },
            locationId: locationId,
            note: orderItems.map(item => `${item.name} x${item.quantity}`).join(', ')
        });
        
        res.json({
            success: true,
            paymentId: response.result.payment.id,
            orderId: response.result.payment.orderId
        });
    } catch (error) {
        console.error('Payment error:', error);
        const errorMessage = error.result?.errors?.[0]?.detail || error.message || 'Payment failed';
        res.status(400).json({
            success: false,
            message: errorMessage
        });
    }
});

// Health check endpoint (Render uses this)
app.get('/health', (req, res) => {
    res.json({ status: 'ok', environment: environment === Environment.Production ? 'production' : 'sandbox' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${environment === Environment.Production ? 'PRODUCTION' : 'SANDBOX'}`);
});