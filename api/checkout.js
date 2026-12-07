const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const SITE = 'https://buket3klika.hr';

// Katalog: naziv proizvoda -> dopušteni brojevi ruža (cijena se računa na serveru)
const CATALOG = {
    'Crvene Ruže': [19],
    'Roze Ruže': [17, 19],
    'Naranćaste Ruže': [19],
    'Prity Brigitte': [25],
    'Grand Crvene Ruže': [99],
    'Bijele Ruže': [17],
    'Ljubićaste Ruže': [17],
    'Grand Roze Ruže': [49],
    'Grande Bijele Ruže': [49],
};

const CUSTOM_COLORS = ['Crvena', 'Roza', 'Bijela', 'Ljubičasta', 'Narančasta', 'Miješano'];

// Kodovi za popust provjeravaju se ovdje, ne u pregledniku
const DISCOUNTS = {
    buket3klika10: (base) => base * 0.10,
    buket3klika15: (base) => base * 0.15,
    promo50: (base) => (base > 100 ? 50 : 0),
};

const pricePerRose = (count) => (count >= 99 ? 2.0 : 2.5);
const clean = (v, max = 300) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const body = req.body || {};
        const productName = clean(body.product_name, 120);
        const count = parseInt(body.rose_count, 10);
        const orderId = clean(body.order_id, 40);
        const address = clean(body.delivery_address);
        const time = clean(body.delivery_time, 120);
        const phone = clean(body.customer_phone, 40);
        const code = clean(body.discount_code, 40).toLowerCase();

        if (!productName || !Number.isInteger(count)) {
            return res.status(400).json({ error: 'Nedostaju podaci o proizvodu.' });
        }

        let valid = false;
        if (CATALOG[productName]) {
            valid = CATALOG[productName].includes(count);
        } else {
            const m = productName.match(/^Buket po želji: (\d+) (.+) ruža$/);
            valid = !!m && parseInt(m[1], 10) === count && CUSTOM_COLORS.includes(m[2]) && count >= 17 && count <= 500;
        }
        if (!valid) {
            return res.status(400).json({ error: 'Nepoznat proizvod. Osvježite stranicu i pokušajte ponovno.' });
        }

        const base = count * pricePerRose(count);
        let discount = 0;
        if (code) {
            if (!DISCOUNTS[code]) return res.status(400).json({ error: 'Kod za popust nije valjan.' });
            discount = DISCOUNTS[code](base);
        }
        const total = Math.max(base - discount, 1);
        const amount = Math.round(total * 100);

        const summary = `Narudžba ${orderId || '-'} | ${productName} | Dostava: ${address || '-'} | Termin: ${time || '-'}${phone ? ' | Tel: ' + phone : ''}${code ? ' | Kod: ' + code : ''}`;

        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'eur',
                    product_data: {
                        name: productName,
                        description: `Dostava: ${address || '-'} | Termin: ${time || '-'}`.slice(0, 500),
                    },
                    unit_amount: amount,
                },
                quantity: 1,
            }],
            payment_intent_data: {
                description: summary.slice(0, 1000),
                metadata: { order_id: orderId, delivery_address: address, delivery_time: time, customer_phone: phone, discount_code: code },
            },
            phone_number_collection: { enabled: !phone },
            success_url: `${SITE}/?payment=success&order_id=${encodeURIComponent(orderId)}`,
            cancel_url: `${SITE}/?payment=cancelled`,
            metadata: { order_id: orderId, delivery_address: address, delivery_time: time, customer_phone: phone, discount_code: code },
        });

        res.status(200).json({ url: session.url, sessionId: session.id, amount: total });
    } catch (error) {
        console.error('Stripe error:', error);
        res.status(500).json({ error: 'Plaćanje trenutno nije dostupno. Molimo pokušajte ponovno ili nas nazovite.' });
    }
};
