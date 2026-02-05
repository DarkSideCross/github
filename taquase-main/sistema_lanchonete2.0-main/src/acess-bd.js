const fs = require('node:fs');
const path = require('node:path');

exports.bd = {
    async getOrdersBD(type) { 
        const ORDERS_BD = require('./data/orders.json');
        if (type === 'ENTREGA') {
            return ORDERS_BD.filter(order => order.type === type);
        } else if (type === 'RETIRADA') {
            return ORDERS_BD.filter(order => order.type === type);
        }
        return ORDERS_BD;
    },
    
    async setOrdersBD(GLOBAL_ORDERS) {
        fs.writeFileSync(path.resolve(__dirname, './data/orders.json'), JSON.stringify(GLOBAL_ORDERS), 'utf-8');
    },

    async getOrderBD(id) {
        return (await this.getOrdersBD()).find(order => order.id === id);
    },

    async setNewOrdersBD(orders) {
        const ORDERS_BD = await this.getOrdersBD();
        ORDERS_BD.push(...orders);
        await this.setOrdersBD(ORDERS_BD);
    },

    async updateStatus(id) {
        const ORDERS_BD = await this.getOrdersBD();
        const order = ORDERS_BD.find(order => order.id === id); 

        const allStatus = {
            "0": "NÃO",
            "1": "PAGO",
            "2": "OK"
        }

        if (order.option >= 2) {
            order.option -= order.option + 1;
        }

        const status = allStatus[++order.option];
        order.status = status;
        this.setOrdersBD(ORDERS_BD);
        return status;
    },

    async setMotoboyBD(id, motoboy) {
        const ORDERS_BD = await this.getOrdersBD();
        for (let i = 0; i < ORDERS_BD.length; i++) {
            const currentOrder = ORDERS_BD[i];
            if (currentOrder.id === id) {
                currentOrder.motoboy = motoboy;
                return this.setOrdersBD(ORDERS_BD);
            }
        }   
    },
    
    async updateOrdersBD(currentOrdersWithdraw) {
        const ORDERS_BD = await this.getOrdersBD();
        const ordersWithdrawBD = ORDERS_BD.filter(order => order.type === 'RETIRADA');
        const nonExistentOrders = [];
        
        for(let i = 0; i < currentOrdersWithdraw.length; i++) {
            const currentOrderWithdraw = currentOrdersWithdraw[i];
            const { id } = currentOrderWithdraw;
            let existOrder = false;
            for(let j = 0; j < ordersWithdrawBD.length; j++) {
                const orderWithdrawBD = ordersWithdrawBD[j];
    
                if (orderWithdrawBD.id === currentOrderWithdraw.id) {
                    orderWithdrawBD.total = currentOrderWithdraw.total;
                    existOrder = true;
                    break;
                }
            }
    
            if (!existOrder) {
                nonExistentOrders.push({ id });
            }
        }
    
        if (nonExistentOrders.length > 0) return nonExistentOrders;
    
        await this.setOrdersBD(ORDERS_BD);
    },

    async resetOrdersBD() {
        await this.setOrdersBD([]);
    },

    async resetResultBD() {
        fs.writeFileSync(path.resolve(__dirname, './data/result.json'), JSON.stringify({
            totalWithdraw: 0,
            totalDelivery: 0,
            total: 0
        }), 'utf-8');
    }
}





