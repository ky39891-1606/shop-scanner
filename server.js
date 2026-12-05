const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// मॉल का डिफ़ॉल्ट सामान (आप नया सामान भी जोड़ सकते हैं)
let productCatalog = {
    "8901058000290": { name: "Maggi 2-Minute Noodles 70g", price: 14, gst: 12 },
    "8901063092617": { name: "Britannia Good Day Cashew 100g", price: 25, gst: 18 },
    "8901725121228": { name: "Aashirvaad Shudh Chakki Atta 5kg", price: 245, gst: 5 },
    "8901030704352": { name: "Surf Excel Easy Wash 1kg", price: 135, gst: 18 },
    "8901262010023": { name: "Amul Butter Pasteurised 100g", price: 58, gst: 12 },
    "8901491101837": { name: "Lay's India's Magic Masala 50g", price: 20, gst: 12 },
    "8902080000227": { name: "Coca-Cola Soft Drink 750ml", price: 40, gst: 28 }
};

app.get('/api/products', (req, res) => {
    res.json(productCatalog);
});

app.get('/api/lookup/:code', (req, res) => {
    const code = req.params.code.trim();
    if (productCatalog[code]) {
        res.json({ found: true, code, ...productCatalog[code] });
    } else {
        res.json({ found: false, code });
    }
});

app.post('/api/products', (req, res) => {
    const { code, name, price, gst } = req.body;
    if (!code || !name || !price) return res.status(400).json({ error: "Missing fields" });
    productCatalog[code.trim()] = {
        name: name.trim(),
        price: parseFloat(price),
        gst: parseFloat(gst) || 0
    };
    io.emit('catalog-updated', productCatalog);
    res.json({ success: true, catalog: productCatalog });
});

io.on('connection', (socket) => {
    socket.on('join-room', (roomCode) => {
        const cleanCode = String(roomCode || '').trim();
        if (cleanCode) {
            socket.join(cleanCode);
        }
    });

    socket.on('mobile-connected', (data) => {
        if (data && data.roomCode) {
            io.to(String(data.roomCode).trim()).emit('mobile-joined', {
                device: data.device || 'Mobile Scanner'
            });
        }
    });

    socket.on('product-scanned', (data) => {
        if (data && data.roomCode && data.code) {
            io.to(String(data.roomCode).trim()).emit('product-scanned', {
                roomCode: String(data.roomCode).trim(),
                code: String(data.code).trim()
            });
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART MART MALL POS running on port ${PORT}`);
});
