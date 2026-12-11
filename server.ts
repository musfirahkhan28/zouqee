import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type UserRole = 'customer' | 'admin' | 'manager' | 'storekeeper' | 'superadmin';
type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
type PaymentMethod = 'Cash on Delivery' | 'Credit / Debit Card' | 'JazzCash / EasyPaisa';
type StockMovementType = 'IN' | 'OUT' | 'TRANSFER';

interface StoredUser {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

interface Product {
  id: number;
  name: string;
  category: 'women' | 'men';
  subcategory: string;
  price: number;
  discountPercent: number;
  isNewArrival: boolean;
  description: string;
  imageUrl: string;
  sizes: string[];
  inStock: boolean;
  createdAt: string;
}

interface CartItem {
  id: number;
  userId: number;
  productId: number;
  size: string;
  quantity: number;
}

interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  size: string;
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  userId: number;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  deliveryLocation: string;
  paymentMethod: PaymentMethod;
  phone: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
}

interface Warehouse {
  id: number;
  name: string;
  location: string;
}

interface Supplier {
  id: number;
  name: string;
  phone: string;
}

interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  reorderLevel: number;
  physicalCount: number;
  warehouseId: number;
  supplierId: number;
}

interface StockMovement {
  id: number;
  itemId: number;
  itemName: string;
  movementType: StockMovementType;
  quantity: number;
  warehouseId: number;
  warehouseName: string;
  referenceNote: string;
  performedBy: string;
  createdAt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  products: Product[];
  cartItems: CartItem[];
  orders: Order[];
  warehouses: Warehouse[];
  suppliers: Supplier[];
  inventoryItems: InventoryItem[];
  stockMovements: StockMovement[];
  counters: {
    user: number;
    product: number;
    cartItem: number;
    order: number;
    orderItem: number;
    warehouse: number;
    supplier: number;
    inventoryItem: number;
    stockMovement: number;
  };
}

interface AuthRequest extends Request {
  user?: StoredUser;
}

const DATA_DIR = path.resolve(__dirname, '.data');
const DB_PATH = path.join(DATA_DIR, 'zouqee-db.json');
const SECRET_PATH = path.join(DATA_DIR, '.session_secret');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_PATH)) {
    return fs.readFileSync(SECRET_PATH, 'utf-8').trim();
  }
  const secret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_PATH, secret, 'utf-8');
  return secret;
}

const SESSION_SECRET = getSessionSecret();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(userId: number): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now() }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): number | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: number;
    };
    return typeof parsed.uid === 'number' ? parsed.uid : null;
  } catch {
    return null;
  }
}

function createInitialDb(): DatabaseSchema {
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  return {
    users: [
      {
        id: 1,
        name: 'Zouqee Super Admin',
        email: 'superadmin@zouqee.com',
        passwordHash: hashPassword('superadmin123'),
        role: 'superadmin',
        createdAt: now,
      },
      {
        id: 2,
        name: 'Zouqee Store Admin',
        email: 'admin@zouqee.com',
        passwordHash: hashPassword('admin123'),
        role: 'admin',
        createdAt: now,
      },
      {
        id: 3,
        name: 'Tariq Mahmood',
        email: 'manager@zouqee.com',
        passwordHash: hashPassword('manager123'),
        role: 'manager',
        createdAt: now,
      },
      {
        id: 4,
        name: 'Bilal Raza',
        email: 'storekeeper@zouqee.com',
        passwordHash: hashPassword('storekeeper123'),
        role: 'storekeeper',
        createdAt: now,
      },
      {
        id: 5,
        name: 'Ayesha Khan',
        email: 'customer@gmail.com',
        passwordHash: hashPassword('customer123'),
        role: 'customer',
        createdAt: now,
      },
    ],
    products: [
      {
        id: 1,
        name: 'Ivory Tassel Kaftan Set',
        category: 'women',
        subcategory: 'Pret',
        price: 6490,
        discountPercent: 10,
        isNewArrival: false,
        description:
          'Relaxed ivory cotton kaftan finished with handcrafted multicolor tassels along the neckline, cuffs, and side slits, paired with straight trousers.',
        imageUrl: '/src/assets/images/women_ivory_kaftan_1796977653137.jpg',
        sizes: ['S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 2,
        name: 'Blush Collared Tunic',
        category: 'women',
        subcategory: 'Essentials',
        price: 4290,
        discountPercent: 0,
        isNewArrival: false,
        description:
          'Minimalist blush-pink tunic crafted from breathable matte crepe with a crisp shirt collar, concealed placket, and tailored cuffs.',
        imageUrl: '/src/assets/images/women_blush_tunic_1796977653015.jpg',
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 3,
        name: 'Lilac Organza Embroidered Suit',
        category: 'women',
        subcategory: 'Luxury Pret',
        price: 11990,
        discountPercent: 15,
        isNewArrival: true,
        description:
          'Lilac 3-piece festive ensemble featuring intricate tonal threadwork on airy organza, matched with raw silk trousers and a floral organza dupatta.',
        imageUrl: '/src/assets/images/women_lilac_organza_1796977653468.jpg',
        sizes: ['S', 'M', 'L'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 4,
        name: 'Sky Floral Lawn 3-Piece',
        category: 'women',
        subcategory: 'Unstitched & Pret',
        price: 7890,
        discountPercent: 10,
        isNewArrival: false,
        description:
          'Breezy sky-blue floral printed lawn kurta adorned with lace trims and a lightweight printed chiffon dupatta for warm afternoons.',
        imageUrl: '/src/assets/images/women_sky_lawn_1796977654322.jpg',
        sizes: ['S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 5,
        name: 'Obsidian Textured Kurta',
        category: 'men',
        subcategory: 'Formal Kurta',
        price: 5490,
        discountPercent: 10,
        isNewArrival: false,
        description:
          'Deep black textured cotton kurta detailed with subtle tonal embroidery on the mandarin collar and placket, paired with tailored trousers.',
        imageUrl: '/src/assets/images/men_obsidian_kurta_1796977653870.jpg',
        sizes: ['S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 6,
        name: 'Irish Linen Farshi Kurta',
        category: 'men',
        subcategory: 'Signature Linen',
        price: 8490,
        discountPercent: 15,
        isNewArrival: true,
        description:
          'Signature warm ivory Irish linen Farshi kurta shalwar cut for breathable drape, understated structure, and effortless formal presence.',
        imageUrl: '/src/assets/images/men_irish_linen_1796977654633.jpg',
        sizes: ['M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 7,
        name: 'Midnight Band-Collar Kurta',
        category: 'men',
        subcategory: 'Evening Wear',
        price: 5790,
        discountPercent: 0,
        isNewArrival: false,
        description:
          'Jet-black band-collar kurta in combed Egyptian cotton with concealed buttons and a clean modern silhouette.',
        imageUrl: '/src/assets/images/men_midnight_kurta_1796979018404.jpg',
        sizes: ['S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 8,
        name: 'Mist Blue Casual Shalwar Kameez',
        category: 'men',
        subcategory: 'Everyday',
        price: 4990,
        discountPercent: 0,
        isNewArrival: false,
        description:
          'Soft mist-blue fine cotton shalwar kameez finished with reinforced collar stays and side pockets for all-day comfort.',
        imageUrl: '/src/assets/images/men_mist_shalwar_1796979020035.jpg',
        sizes: ['S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 9,
        name: 'Emerald Silk Zari Ensemble',
        category: 'women',
        subcategory: 'Luxury Pret',
        price: 13490,
        discountPercent: 10,
        isNewArrival: true,
        description:
          'Deep emerald-green silk kurta adorned with antique zari floral embroidery, paired with tailored trousers and an organza dupatta.',
        imageUrl: '/src/assets/images/women_emerald_velvet_1796979019068.jpg',
        sizes: ['S', 'M', 'L'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 10,
        name: 'Chalk Chikankari 2-Piece',
        category: 'women',
        subcategory: 'Pret',
        price: 6890,
        discountPercent: 0,
        isNewArrival: false,
        description:
          'Crisp chalk-white chikankari embroidered cotton kurta matched with airy embroidered wide-leg culottes.',
        imageUrl: '/src/assets/images/women_ivory_chikankari_1796979018541.jpg',
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 11,
        name: 'Charcoal Wool Waistcoat Set',
        category: 'men',
        subcategory: 'Formal Kurta',
        price: 10990,
        discountPercent: 10,
        isNewArrival: true,
        description:
          'Tailored charcoal textured wool waistcoat layered over an ivory cotton kurta shalwar for formal gatherings.',
        imageUrl: '/src/assets/images/men_charcoal_waistcoat_1796979021372.jpg',
        sizes: ['S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
      {
        id: 12,
        name: 'Sage Cotton Mandarin Kurta',
        category: 'men',
        subcategory: 'Signature Linen',
        price: 5990,
        discountPercent: 0,
        isNewArrival: false,
        description:
          'Breathable sage-green linen-cotton mandarin-collar kurta with tonal buttons and tailored cream trousers.',
        imageUrl: '/src/assets/images/men_sage_linen_1796979019996.jpg',
        sizes: ['S', 'M', 'L', 'XL'],
        inStock: true,
        createdAt: now,
      },
    ],
    cartItems: [],
    orders: [
      {
        id: 1001,
        userId: 5,
        customerName: 'Ayesha Khan',
        customerEmail: 'customer@gmail.com',
        shippingAddress: 'House 14-B, Block 13-D, Gulshan-e-Iqbal',
        deliveryLocation: 'Sindh, Karachi - Gulshan-e-Iqbal',
        paymentMethod: 'Cash on Delivery',
        phone: '0321-5550192',
        totalAmount: 10192,
        status: 'Confirmed',
        createdAt: now,
        items: [
          {
            id: 1,
            orderId: 1001,
            productId: 3,
            productName: 'Lilac Organza Embroidered Suit',
            size: 'M',
            quantity: 1,
            price: 10192,
          },
        ],
      },
      {
        id: 1002,
        userId: 5,
        customerName: 'Ayesha Khan',
        customerEmail: 'customer@gmail.com',
        shippingAddress: 'House 14-B, Block 13-D, Gulshan-e-Iqbal',
        deliveryLocation: 'Sindh, Karachi - Gulshan-e-Iqbal',
        paymentMethod: 'JazzCash / EasyPaisa',
        phone: '0321-5550192',
        totalAmount: 5841,
        status: 'Pending',
        createdAt: now,
        items: [
          {
            id: 2,
            orderId: 1002,
            productId: 1,
            productName: 'Ivory Tassel Kaftan Set',
            size: 'S',
            quantity: 1,
            price: 5841,
          },
        ],
      },
    ],
    warehouses: [
      { id: 1, name: 'Bahadurabad Flagship', location: 'Shop # 1, Commercial Plot # 16, Karachi' },
      { id: 2, name: 'Malir Cantt Store', location: '1st Floor, Safa Mall, Malir Cantt' },
      { id: 3, name: 'Manufacturing Unit', location: 'Zouqee Apparel Manufacturing (4H6H+3CC)' },
    ],
    suppliers: [
      { id: 1, name: 'Al-Karam Textile Mills', phone: '+92 21 35001211' },
      { id: 2, name: 'Artisan Embroidery Guild', phone: '+92 321 2985825' },
      { id: 3, name: 'Hibernian Linen Imports', phone: '+92 300 3302231' },
    ],
    inventoryItems: [
      {
        id: 1,
        sku: 'ZQ-W01',
        name: 'Ivory Tassel Kaftan Set',
        category: 'Women Pret',
        unitPrice: 5841,
        quantity: 28,
        reorderLevel: 10,
        physicalCount: 28,
        warehouseId: 1,
        supplierId: 1,
      },
      {
        id: 2,
        sku: 'ZQ-W02',
        name: 'Blush Collared Tunic',
        category: 'Women Essentials',
        unitPrice: 4290,
        quantity: 19,
        reorderLevel: 10,
        physicalCount: 18,
        warehouseId: 1,
        supplierId: 1,
      },
      {
        id: 3,
        sku: 'ZQ-W03',
        name: 'Lilac Organza Embroidered Suit',
        category: 'Women Luxury Pret',
        unitPrice: 10192,
        quantity: 7,
        reorderLevel: 10,
        physicalCount: 7,
        warehouseId: 2,
        supplierId: 2,
      },
      {
        id: 4,
        sku: 'ZQ-W04',
        name: 'Sky Floral Lawn 3-Piece',
        category: 'Women Lawn',
        unitPrice: 7101,
        quantity: 34,
        reorderLevel: 12,
        physicalCount: 34,
        warehouseId: 3,
        supplierId: 1,
      },
      {
        id: 5,
        sku: 'ZQ-M01',
        name: 'Obsidian Textured Kurta',
        category: 'Men Formal',
        unitPrice: 4941,
        quantity: 22,
        reorderLevel: 10,
        physicalCount: 22,
        warehouseId: 1,
        supplierId: 2,
      },
      {
        id: 6,
        sku: 'ZQ-M02',
        name: 'Irish Linen Farshi Kurta',
        category: 'Men Signature Linen',
        unitPrice: 7217,
        quantity: 6,
        reorderLevel: 8,
        physicalCount: 8,
        warehouseId: 2,
        supplierId: 3,
      },
    ],
    stockMovements: [
      {
        id: 1,
        itemId: 3,
        itemName: 'Lilac Organza Embroidered Suit',
        movementType: 'IN',
        quantity: 12,
        warehouseId: 2,
        warehouseName: 'Malir Cantt Store',
        referenceNote: 'PO-2026-041 Initial Festive Dispatch',
        performedBy: 'Tariq Mahmood',
        createdAt: now,
      },
      {
        id: 2,
        itemId: 3,
        itemName: 'Lilac Organza Embroidered Suit',
        movementType: 'OUT',
        quantity: 5,
        warehouseId: 2,
        warehouseName: 'Malir Cantt Store',
        referenceNote: 'Store Floor & Online Orders',
        performedBy: 'Bilal Raza',
        createdAt: now,
      },
      {
        id: 3,
        itemId: 6,
        itemName: 'Irish Linen Farshi Kurta',
        movementType: 'TRANSFER',
        quantity: 6,
        warehouseId: 2,
        warehouseName: 'Malir Cantt Store',
        referenceNote: 'Transferred from Manufacturing Unit',
        performedBy: 'Bilal Raza',
        createdAt: now,
      },
    ],
    counters: {
      user: 6,
      product: 13,
      cartItem: 1,
      order: 1003,
      orderItem: 3,
      warehouse: 4,
      supplier: 4,
      inventoryItem: 7,
      stockMovement: 4,
    },
  };
}

function loadDb(): DatabaseSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    const defaults = createInitialDb();
    let changed = false;

    for (const p of parsed.products) {
      if (p.imageUrl === 'atelier:midnight-kurta') {
        p.imageUrl = '/src/assets/images/men_midnight_kurta_1796979018404.jpg';
        changed = true;
      } else if (p.imageUrl === 'atelier:mist-shalwar') {
        p.imageUrl = '/src/assets/images/men_mist_shalwar_1796979020035.jpg';
        changed = true;
      }
    }

    for (const seedProduct of defaults.products) {
      if (seedProduct.id >= 9 && !parsed.products.some((p) => p.id === seedProduct.id)) {
        parsed.products.push(seedProduct);
        if (parsed.counters.product <= seedProduct.id) {
          parsed.counters.product = seedProduct.id + 1;
        }
        changed = true;
      }
    }

    if (changed) saveDb(parsed);
    return parsed;
  } catch {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
}

function saveDb(db: DatabaseSchema): void {
  ensureDataDir();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

function discountedPrice(price: number, discountPercent: number): number {
  return Math.round((price * (100 - discountPercent)) / 100);
}

const db: DatabaseSchema = loadDb();

const app = express();
app.use(express.json());

// Attach user from Bearer token if present
app.use((req: AuthRequest, _res: Response, next: NextFunction) => {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    const uid = verifyToken(token);
    if (uid !== null) {
      const found = db.users.find((u) => u.id === uid);
      if (found) req.user = found;
    }
  }
  next();
});

function requireRoles(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (roles.length > 0 && !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Access denied for your account role.' });
      return;
    }
    next();
  };
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Auth endpoints
app.get('/api/auth/me', (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.json({ user: null });
    return;
  }
  res.json({ user: sanitizeUser(req.user) });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const expectedRoles = Array.isArray(req.body?.expectedRoles)
    ? (req.body.expectedRoles as UserRole[])
    : null;

  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (expectedRoles && expectedRoles.length > 0 && !expectedRoles.includes(user.role)) {
    res.status(403).json({
      error: `This portal requires ${expectedRoles.join(' / ')} credentials.`,
    });
    return;
  }

  const token = signToken(user.id);
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!name || !email || password.length < 4) {
    res.status(400).json({ error: 'Name, email, and a password (min 4 chars) are required.' });
    return;
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const user: StoredUser = {
    id: db.counters.user++,
    name,
    email,
    passwordHash: hashPassword(password),
    role: 'customer',
    createdAt: now,
  };
  db.users.push(user);
  saveDb(db);

  const token = signToken(user.id);
  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/google', (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const gmail = String(req.body?.gmail || '').trim().toLowerCase();
  if (!name || !gmail || !gmail.includes('@')) {
    res.status(400).json({ error: 'Valid name and Gmail address are required.' });
    return;
  }

  let user = db.users.find((u) => u.email.toLowerCase() === gmail);
  if (!user) {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    user = {
      id: db.counters.user++,
      name,
      email: gmail,
      passwordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
      role: 'customer',
      createdAt: now,
    };
    db.users.push(user);
    saveDb(db);
  }
  const token = signToken(user.id);
  res.json({ token, user: sanitizeUser(user) });
});

// Products
app.get('/api/products', (_req: Request, res: Response) => {
  res.json({ products: db.products });
});

app.post(
  '/api/admin/products',
  requireRoles('admin', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const name = String(req.body?.name || '').trim();
    const category = req.body?.category === 'men' ? 'men' : 'women';
    const subcategory = String(req.body?.subcategory || 'Pret').trim() || 'Pret';
    const price = Math.max(100, Number(req.body?.price) || 0);
    const discountPercent = Math.min(90, Math.max(0, Number(req.body?.discountPercent) || 0));
    const isNewArrival = Boolean(req.body?.isNewArrival);
    const description = String(req.body?.description || '').trim();
    const imageUrl =
      String(req.body?.imageUrl || '').trim() ||
      (category === 'women'
        ? '/src/assets/images/women_ivory_kaftan_1796977653137.jpg'
        : '/src/assets/images/men_obsidian_kurta_1796977653870.jpg');
    const sizes = Array.isArray(req.body?.sizes) && req.body.sizes.length > 0
      ? req.body.sizes.map(String)
      : ['S', 'M', 'L', 'XL'];

    if (!name || !description || price < 100) {
      res.status(400).json({ error: 'Product name, valid price, and description are required.' });
      return;
    }

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const product: Product = {
      id: db.counters.product++,
      name,
      category,
      subcategory,
      price,
      discountPercent,
      isNewArrival,
      description,
      imageUrl,
      sizes,
      inStock: true,
      createdAt: now,
    };
    db.products.unshift(product);
    saveDb(db);
    res.status(201).json({ product });
  }
);

app.patch(
  '/api/admin/products/:id',
  requireRoles('admin', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const product = db.products.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    if (req.body?.price !== undefined) {
      const price = Number(req.body.price);
      if (price >= 100) product.price = price;
    }
    if (req.body?.discountPercent !== undefined) {
      product.discountPercent = Math.min(90, Math.max(0, Number(req.body.discountPercent) || 0));
    }
    if (req.body?.isNewArrival !== undefined) {
      product.isNewArrival = Boolean(req.body.isNewArrival);
    }
    if (req.body?.inStock !== undefined) {
      product.inStock = Boolean(req.body.inStock);
    }
    saveDb(db);
    res.json({ product });
  }
);

app.delete(
  '/api/admin/products/:id',
  requireRoles('admin', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    db.products.splice(idx, 1);
    db.cartItems = db.cartItems.filter((c) => c.productId !== id);
    saveDb(db);
    res.json({ ok: true });
  }
);

// Cart endpoints (customer)
app.get('/api/cart', requireRoles('customer'), (req: AuthRequest, res: Response) => {
  const items = db.cartItems
    .filter((c) => c.userId === req.user!.id)
    .map((c) => ({
      ...c,
      product: db.products.find((p) => p.id === c.productId),
    }))
    .filter((c) => Boolean(c.product));
  res.json({ items });
});

app.post('/api/cart', requireRoles('customer'), (req: AuthRequest, res: Response) => {
  const productId = Number(req.body?.productId);
  const size = String(req.body?.size || 'M');
  const quantity = Math.min(10, Math.max(1, Number(req.body?.quantity) || 1));

  const product = db.products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const existing = db.cartItems.find(
    (c) => c.userId === req.user!.id && c.productId === productId && c.size === size
  );
  if (existing) {
    existing.quantity = Math.min(10, existing.quantity + quantity);
  } else {
    db.cartItems.push({
      id: db.counters.cartItem++,
      userId: req.user!.id,
      productId,
      size,
      quantity,
    });
  }
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/cart/merge', requireRoles('customer'), (req: AuthRequest, res: Response) => {
  const incoming = Array.isArray(req.body?.items) ? req.body.items : [];
  for (const item of incoming) {
    const productId = Number(item?.productId);
    const size = String(item?.size || 'M');
    const quantity = Math.min(10, Math.max(1, Number(item?.quantity) || 1));
    if (!db.products.some((p) => p.id === productId)) continue;
    const existing = db.cartItems.find(
      (c) => c.userId === req.user!.id && c.productId === productId && c.size === size
    );
    if (existing) {
      existing.quantity = Math.min(10, existing.quantity + quantity);
    } else {
      db.cartItems.push({
        id: db.counters.cartItem++,
        userId: req.user!.id,
        productId,
        size,
        quantity,
      });
    }
  }
  saveDb(db);
  res.json({ ok: true });
});

app.patch('/api/cart/:id', requireRoles('customer'), (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const quantity = Math.min(10, Math.max(1, Number(req.body?.quantity) || 1));
  const item = db.cartItems.find((c) => c.id === id && c.userId === req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }
  item.quantity = quantity;
  saveDb(db);
  res.json({ item });
});

app.delete('/api/cart/:id', requireRoles('customer'), (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const idx = db.cartItems.findIndex((c) => c.id === id && c.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }
  db.cartItems.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

// Orders
app.get('/api/orders/mine', requireRoles('customer'), (req: AuthRequest, res: Response) => {
  const orders = db.orders
    .filter((o) => o.userId === req.user!.id)
    .sort((a, b) => b.id - a.id);
  res.json({ orders });
});

app.post('/api/orders', requireRoles('customer'), (req: AuthRequest, res: Response) => {
  const deliveryLocation = String(req.body?.deliveryLocation || '').trim();
  const shippingAddress = String(req.body?.shippingAddress || '').trim();
  const phone = String(req.body?.phone || '').trim();
  const paymentMethod = (String(req.body?.paymentMethod || 'Cash on Delivery') as PaymentMethod);

  if (!deliveryLocation || !shippingAddress || !phone) {
    res.status(400).json({ error: 'Delivery location, street address, and phone number are required.' });
    return;
  }

  const userCart = db.cartItems.filter((c) => c.userId === req.user!.id);
  if (userCart.length === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  const orderId = db.counters.order++;
  let subtotal = 0;
  const orderItems: OrderItem[] = [];

  for (const ci of userCart) {
    const product = db.products.find((p) => p.id === ci.productId);
    if (!product) continue;
    const unitPrice = discountedPrice(product.price, product.discountPercent);
    subtotal += unitPrice * ci.quantity;
    orderItems.push({
      id: db.counters.orderItem++,
      orderId,
      productId: product.id,
      productName: product.name,
      size: ci.size,
      quantity: ci.quantity,
      price: unitPrice,
    });
  }

  const deliveryFee = subtotal >= 5000 ? 0 : 145;
  const totalAmount = subtotal + deliveryFee;
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const order: Order = {
    id: orderId,
    userId: req.user!.id,
    customerName: req.user!.name,
    customerEmail: req.user!.email,
    shippingAddress,
    deliveryLocation,
    paymentMethod,
    phone,
    totalAmount,
    status: 'Pending',
    createdAt: now,
    items: orderItems,
  };

  db.orders.unshift(order);
  db.cartItems = db.cartItems.filter((c) => c.userId !== req.user!.id);
  saveDb(db);
  res.status(201).json({ order });
});

app.get(
  '/api/admin/orders',
  requireRoles('admin', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const statusFilter = String(req.query.status || 'All');
    const orders =
      statusFilter === 'All'
        ? db.orders
        : db.orders.filter((o) => o.status === statusFilter);
    res.json({ orders });
  }
);

app.patch(
  '/api/admin/orders/:id/status',
  requireRoles('admin', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '') as OrderStatus;
    const allowed: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const order = db.orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    order.status = status;
    saveDb(db);
    res.json({ order });
  }
);

// Inventory & Warehouse
app.get(
  '/api/inventory',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (_req: AuthRequest, res: Response) => {
    res.json({
      items: db.inventoryItems,
      warehouses: db.warehouses,
      suppliers: db.suppliers,
      movements: db.stockMovements,
    });
  }
);

app.post(
  '/api/inventory/items',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const sku = String(req.body?.sku || '').trim().toUpperCase();
    const name = String(req.body?.name || '').trim();
    const category = String(req.body?.category || 'Apparel').trim();
    const unitPrice = Math.max(0, Number(req.body?.unitPrice) || 0);
    const quantity = Math.max(0, Number(req.body?.quantity) || 0);
    const reorderLevel = Math.max(0, Number(req.body?.reorderLevel) || 10);
    const warehouseId = Number(req.body?.warehouseId) || db.warehouses[0]?.id || 1;
    const supplierId = Number(req.body?.supplierId) || db.suppliers[0]?.id || 1;

    if (!sku || !name) {
      res.status(400).json({ error: 'SKU and Item Name are required.' });
      return;
    }
    if (db.inventoryItems.some((i) => i.sku.toUpperCase() === sku)) {
      res.status(409).json({ error: 'An inventory item with this SKU already exists.' });
      return;
    }

    const item: InventoryItem = {
      id: db.counters.inventoryItem++,
      sku,
      name,
      category,
      unitPrice,
      quantity,
      reorderLevel,
      physicalCount: quantity,
      warehouseId,
      supplierId,
    };
    db.inventoryItems.unshift(item);
    saveDb(db);
    res.status(201).json({ item });
  }
);

app.patch(
  '/api/inventory/items/:id',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const item = db.inventoryItems.find((i) => i.id === id);
    if (!item) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }
    if (req.body?.name !== undefined) item.name = String(req.body.name).trim() || item.name;
    if (req.body?.unitPrice !== undefined) item.unitPrice = Math.max(0, Number(req.body.unitPrice) || 0);
    if (req.body?.reorderLevel !== undefined) item.reorderLevel = Math.max(0, Number(req.body.reorderLevel) || 0);
    if (req.body?.physicalCount !== undefined) item.physicalCount = Math.max(0, Number(req.body.physicalCount) || 0);
    saveDb(db);
    res.json({ item });
  }
);

app.post(
  '/api/inventory/items/:id/reconcile',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const item = db.inventoryItems.find((i) => i.id === id);
    if (!item) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }
    item.quantity = item.physicalCount;
    saveDb(db);
    res.json({ item });
  }
);

app.delete(
  '/api/inventory/items/:id',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = db.inventoryItems.findIndex((i) => i.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }
    db.inventoryItems.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  }
);

app.post(
  '/api/inventory/movements',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const itemId = Number(req.body?.itemId);
    const movementType = String(req.body?.movementType || 'IN') as StockMovementType;
    const quantity = Math.max(1, Number(req.body?.quantity) || 1);
    const warehouseId = Number(req.body?.warehouseId);
    const referenceNote = String(req.body?.referenceNote || '').trim() || 'Manual adjustment';

    const item = db.inventoryItems.find((i) => i.id === itemId);
    if (!item) {
      res.status(404).json({ error: 'Inventory item not found.' });
      return;
    }
    const warehouse = db.warehouses.find((w) => w.id === warehouseId);

    if (movementType === 'IN') {
      item.quantity += quantity;
      item.physicalCount += quantity;
    } else if (movementType === 'OUT') {
      item.quantity = Math.max(0, item.quantity - quantity);
      item.physicalCount = Math.max(0, item.physicalCount - quantity);
    } else if (movementType === 'TRANSFER' && warehouse) {
      item.warehouseId = warehouse.id;
    }

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const movement: StockMovement = {
      id: db.counters.stockMovement++,
      itemId: item.id,
      itemName: item.name,
      movementType,
      quantity,
      warehouseId: warehouse?.id || item.warehouseId,
      warehouseName: warehouse?.name || 'Main',
      referenceNote,
      performedBy: req.user!.name,
      createdAt: now,
    };
    db.stockMovements.unshift(movement);
    saveDb(db);
    res.status(201).json({ movement, item });
  }
);

app.post(
  '/api/inventory/warehouses',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const name = String(req.body?.name || '').trim();
    const location = String(req.body?.location || '').trim();
    if (!name || !location) {
      res.status(400).json({ error: 'Warehouse name and location are required.' });
      return;
    }
    const warehouse: Warehouse = {
      id: db.counters.warehouse++,
      name,
      location,
    };
    db.warehouses.push(warehouse);
    saveDb(db);
    res.status(201).json({ warehouse });
  }
);

app.delete(
  '/api/inventory/warehouses/:id',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = db.warehouses.findIndex((w) => w.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Warehouse not found.' });
      return;
    }
    db.warehouses.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  }
);

app.post(
  '/api/inventory/suppliers',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    if (!name || !phone) {
      res.status(400).json({ error: 'Supplier name and phone are required.' });
      return;
    }
    const supplier: Supplier = {
      id: db.counters.supplier++,
      name,
      phone,
    };
    db.suppliers.push(supplier);
    saveDb(db);
    res.status(201).json({ supplier });
  }
);

app.delete(
  '/api/inventory/suppliers/:id',
  requireRoles('admin', 'manager', 'storekeeper', 'superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = db.suppliers.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Supplier not found.' });
      return;
    }
    db.suppliers.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  }
);

// Super Admin
app.get(
  '/api/superadmin/overview',
  requireRoles('superadmin'),
  (_req: AuthRequest, res: Response) => {
    res.json({
      users: db.users.map(sanitizeUser),
      orders: db.orders,
    });
  }
);

app.post(
  '/api/superadmin/users',
  requireRoles('superadmin'),
  (req: AuthRequest, res: Response) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = (String(req.body?.role || 'admin') as UserRole);

    if (!name || !email || password.length < 4) {
      res.status(400).json({ error: 'Name, email, and password (min 4 chars) are required.' });
      return;
    }
    if (!['admin', 'manager', 'storekeeper'].includes(role)) {
      res.status(400).json({ error: 'Invalid staff role.' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const user: StoredUser = {
      id: db.counters.user++,
      name,
      email,
      passwordHash: hashPassword(password),
      role,
      createdAt: now,
    };
    db.users.push(user);
    saveDb(db);
    res.status(201).json({ user: sanitizeUser(user) });
  }
);

app.delete(
  '/api/superadmin/users/:id',
  requireRoles('superadmin'),
  (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (db.users[idx].role === 'superadmin') {
      res.status(400).json({ error: 'Super Admin account is protected.' });
      return;
    }
    db.users.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  }
);

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zouqee server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
