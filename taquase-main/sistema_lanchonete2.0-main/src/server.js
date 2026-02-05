const path = require('node:path');
const express = require('express');
const { bd } = require('./acess-bd');
const { SECONDS_TO_REQUEST } = require('./config/config.json');
const { getServerOrders, filterNewOrders, calculateResult } = require('./orders-tools');

const app = express();

app.set('views', path.resolve(__dirname, '../views'));
app.set('view engine', 'ejs');
app.use(express.static(path.resolve(__dirname, '../static')));
app.use(express.json());

app.get('/', async (req, res) => {
    res.render('index', { 
        ordersDelivery: await bd.getOrdersBD('ENTREGA'),
        ordersWithdrawLength: (await bd.getOrdersBD('RETIRADA')).length
    });
});

app.get('/update-orders', async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders?.();

    process.tick = (newOrdersDelivery) => {
        res.write('event: tick\n');
        res.write(`data: ${JSON.stringify(newOrdersDelivery)}\n\n`);
    };
});

app.post('calculate-total', async (req, res) => {
    const ordersWithdraw = req.body;
    const nonExistentOrders = await bd.updateOrdersBD(ordersWithdraw);

    if (nonExistentOrders) {
        res.json({
            sucess: false,
            nonExistentOrders
        })
        return;
    } 

    res.json({
        sucess: true,
        result: calculateResult()
    })
});

app.post('/update-status', async (req, res) => {
    const { id } = req.body;

    const status = await bd.updateStatus(id);

    res.json({ sucess: true, status });
});

app.post('/motoboy', async (req, res) => {
    const { id, motoboy } = req.body;
    await bd.setMotoboyBD(id, motoboy);
    res.json({ sucess: true });
});

(async () => {
    if (process.argv[2] === 'reset') {
        await bd.resetOrdersBD();
        await bd.resetResultBD();
        await bd.setOrdersBD(
            await getServerOrders()
        );   
    } 
    return
})().then(() => {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`LOCALHOST:${PORT}`);

        setInterval(async () => {
            const currentOrders = await getServerOrders();
            const ORDERS_BD = await bd.getOrdersBD();
            const newOrders = filterNewOrders(ORDERS_BD, currentOrders);
            await bd.setNewOrdersBD(newOrders);
            
            const newOrdersDelivery = newOrders.filter(newOrder => newOrder.type === 'ENTREGA');
            process.tick(newOrdersDelivery);
        }, SECONDS_TO_REQUEST * 1000)
    })
})