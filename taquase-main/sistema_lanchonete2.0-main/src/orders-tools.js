const { compareAsc, format } = require('date-fns');
const { bd } = require('./acess-bd');
const { TOKEN } = require('./config/config.json');
const URL_FINISH = 'https://orders-home-api.anota.ai/auth/order/home-production?page=1&check=2&limit=500';
const URL_PRODUCTION = 'https://orders-home-api.anota.ai/auth/order/home-production?page=1&check=1&limit=500';

format(new Date(2014, 5, 2), "yyyy-MM-dd");

async function fetchOrders (url) {
    return (await (await fetch(url, {
        "headers": {
            "authorization": TOKEN
        }
    })).json()).docs;
}

async function getServerOrders () {
    const ordersProduction = await fetchOrders(URL_PRODUCTION)
    const ordersFinish = await fetchOrders(URL_FINISH);

    const orders = ordersProduction.filter(orderProduction => {
        let isDuplicated = false;
        ordersFinish.forEach(orderFinish => {
            if (orderProduction.numorder === orderFinish.numorder) {
                isDuplicated = true;
            }
        })
        return !isDuplicated;
    }).concat(ordersFinish);

    const ordersFormated = orders.map((order) => {
        const { createdAt, numorder, total, deliverymode, payed, deliveryprice, ifood_id } = order;

        const couponPrice = order.coupon ? order.coupon.totalOff : 0;
        const is_ifood = ifood_id ? true : false;
        const fee = deliveryprice;

        return {
            id: numorder,
            total: is_ifood && couponPrice > 5 ? total + couponPrice - 5 : total,
            type: deliverymode === 'delivery' ? 'ENTREGA' : 'RETIRADA',
            status: "NÃO",
            fee: is_ifood ? (fee < 8.99 ? fee + 2 : fee + 1) : fee,
            date: createdAt,
            is_ifood,
            motoboy: 'N/A',
            option: 0
        };
    })
    
    return ordersFormated.sort((a, b) => compareAsc(new Date(a.date), new Date(b.date)));
}

function filterNewOrders (oldOrders, currentOrders) {
    const newOrders = [];
    currentOrders.forEach(currentOrder => {
        let existOrder = false;
        for (let i = 0; i < oldOrders.length; i++) {
            const oldOrder = oldOrders[i];
            if (currentOrder.id === oldOrder.id) {
                existOrder = true;
                break;
            }
        }
        if (!existOrder) {
            newOrders.push(currentOrder);
        }
    })
    return newOrders;
}

async function calculateResult() {
    const ordersDelivery = await bd.getOrdersBD('ENTREGA');
    const totalDelivery = ordersDelivery.reduce((acc, order) => acc + order.total, 0);    
    const ordersWithdraw = await bd.getOrdersBD('RETIRADA');
    const totalWithdraw = ordersWithdraw.reduce((acc, order) => acc + order.total, 0);

    return {
        totalDelivery: totalDelivery.toFixed(2),
        totalWithdraw: totalWithdraw.toFixed(2),
        total: (totalWithdraw + totalDelivery).toFixed(2)
    };
}

exports.getServerOrders = getServerOrders;
exports.filterNewOrders = filterNewOrders;
exports.calculateResult = calculateResult;
