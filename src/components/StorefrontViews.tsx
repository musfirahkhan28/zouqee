import { useEffect, useState } from 'react';
import type { Product, ProductCategory, User } from '../types';
import { DELIVERY_LOCATIONS, discountedPrice, formatPKR } from '../lib/api';
import { ProductMedia } from './ProductMedia';
import type { AppRoute } from './NavbarAndFooter';

interface ProductCardProps {
  product: Product;
  variant: 'home' | 'catalog';
  onSelect: (product: Product) => void;
}

function ProductCard({ product, variant, onSelect }: ProductCardProps) {
  const finalPrice = discountedPrice(product.price, product.discountPercent);
  return (
    <div className="product-card">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="product-card-img-wrap"
        style={{ border: 'none', padding: 0, cursor: 'pointer' }}
      >
        <ProductMedia imageUrl={product.imageUrl} name={product.name} />
      </button>

      <div className="product-info">
        <div>
          <div className="product-sub">{product.subcategory}</div>
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="product-title"
            style={{ background: 'none', border: 'none', padding: 0 }}
          >
            {product.name}
          </button>
          <div className="product-price">
            {formatPKR(finalPrice)}
            {product.discountPercent > 0 && (
              <>
                <span
                  style={{
                    textDecoration: 'line-through',
                    color: 'var(--text-muted)',
                    fontWeight: 400,
                    fontSize: '0.82rem',
                    marginLeft: '6px',
                  }}
                >
                  {formatPKR(product.price)}
                </span>
                {variant === 'catalog' && (
                  <span
                    className="badge dark"
                    style={{ marginLeft: '6px', fontSize: '0.68rem' }}
                  >
                    -{product.discountPercent}%
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className={variant === 'catalog' ? 'btn btn-primary' : 'btn btn-outline'}
          style={{ textAlign: 'center', padding: '9px 14px', fontSize: '0.8rem' }}
        >
          View &amp; Order
        </button>
      </div>
    </div>
  );
}

interface HomeViewProps {
  products: Product[];
  onNavigate: (route: AppRoute) => void;
  onSelectProduct: (product: Product) => void;
}

export function HomeView({ products, onNavigate, onSelectProduct }: HomeViewProps) {
  const newArrivals = products.filter((p) => p.isNewArrival);
  const featuredSlides = newArrivals.length > 0 ? newArrivals : products.slice(0, 2);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (featuredSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % featuredSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [featuredSlides.length]);

  const womenProducts = products.filter((p) => p.category === 'women').slice(0, 6);
  const menProducts = products.filter((p) => p.category === 'men').slice(0, 6);

  const heroWomen = products.find((p) => p.id === 3) || womenProducts[0];
  const heroMen = products.find((p) => p.id === 6) || menProducts[0];

  const moveSlide = (delta: number) => {
    setCurrentSlide((prev) => (prev + delta + featuredSlides.length) % featuredSlides.length);
  };

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div>
            <div className="hero-tag">Zouqee Signature Collection</div>
            <h1>
              Modern Craftsmanship.
              <br />
              Timeless Silhouettes.
            </h1>
            <p>
              Discover curated Women&apos;s Pret and Men&apos;s Eastern essentials designed with
              breathable fabrics, clean tailoring, and effortless elegance.
            </p>
            <div className="btn-group">
              <button
                type="button"
                onClick={() => onNavigate('women')}
                className="btn btn-primary"
              >
                Shop Women&apos;s Wear
              </button>
              <button
                type="button"
                onClick={() => onNavigate('men')}
                className="btn btn-outline"
              >
                Shop Men&apos;s Wear
              </button>
            </div>
          </div>

          <div className="hero-media">
            {heroWomen && (
              <button
                type="button"
                onClick={() => onSelectProduct(heroWomen)}
                className="hero-media-card"
                style={{ padding: 0, cursor: 'pointer', background: 'none' }}
              >
                <ProductMedia imageUrl={heroWomen.imageUrl} name="Zouqee Women's Collection" />
              </button>
            )}
            {heroMen && (
              <button
                type="button"
                onClick={() => onSelectProduct(heroMen)}
                className="hero-media-card"
                style={{ padding: 0, cursor: 'pointer', background: 'none' }}
              >
                <ProductMedia imageUrl={heroMen.imageUrl} name="Zouqee Men's Collection" />
              </button>
            )}
          </div>
        </div>
      </section>

      {featuredSlides.length > 0 && (
        <section className="container" style={{ paddingBottom: '10px' }}>
          <div className="section-header">
            <div>
              <div className="product-sub">Limited Time Offer</div>
              <h2>New Arrivals &mdash; Special Discounts</h2>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => moveSlide(-1)}
                className="btn btn-outline"
                style={{ padding: '6px 14px' }}
              >
                &larr;
              </button>
              <button
                type="button"
                onClick={() => moveSlide(1)}
                className="btn btn-outline"
                style={{ padding: '6px 14px' }}
              >
                &rarr;
              </button>
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              overflow: 'hidden',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--bg-light)',
            }}
          >
            <div
              style={{
                display: 'flex',
                transition: 'transform 0.4s ease',
                transform: `translateX(-${(currentSlide % featuredSlides.length) * 100}%)`,
              }}
            >
              {featuredSlides.map((p) => {
                const finalP = discountedPrice(p.price, p.discountPercent);
                return (
                  <div key={p.id} className="new-arrival-slide">
                    <div
                      style={{
                        width: '100%',
                        height: '380px',
                        borderRadius: 'var(--radius)',
                        border: '1px solid var(--border)',
                        overflow: 'hidden',
                        backgroundColor: '#fff',
                      }}
                    >
                      <ProductMedia imageUrl={p.imageUrl} name={p.name} />
                    </div>
                    <div>
                      <span className="badge dark" style={{ marginBottom: '12px' }}>
                        New Arrival &bull; {p.discountPercent}% OFF
                      </span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '10px' }}>
                        {p.name}
                      </h3>
                      <p style={{ color: 'var(--text-grey)', marginBottom: '18px' }}>
                        {p.description}
                      </p>
                      <div style={{ marginBottom: '22px' }}>
                        <span style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                          {formatPKR(finalP)}
                        </span>
                        {p.discountPercent > 0 && (
                          <span
                            style={{
                              textDecoration: 'line-through',
                              color: 'var(--text-muted)',
                              marginLeft: '10px',
                            }}
                          >
                            {formatPKR(p.price)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(p)}
                        className="btn btn-primary"
                      >
                        Shop Now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section className="container">
        <div className="section-header">
          <h2>Women&apos;s Wear</h2>
          <button
            type="button"
            onClick={() => onNavigate('women')}
            className="section-header-link"
            style={{ background: 'none', border: 'none', padding: 0 }}
          >
            View All Women&apos;s &rarr;
          </button>
        </div>
        <div className="product-grid">
          {womenProducts.map((p) => (
            <ProductCard key={p.id} product={p} variant="home" onSelect={onSelectProduct} />
          ))}
        </div>
      </section>

      <section className="container" style={{ paddingTop: '10px' }}>
        <div className="section-header">
          <h2>Men&apos;s Wear</h2>
          <button
            type="button"
            onClick={() => onNavigate('men')}
            className="section-header-link"
            style={{ background: 'none', border: 'none', padding: 0 }}
          >
            View All Men&apos;s &rarr;
          </button>
        </div>
        <div className="product-grid">
          {menProducts.map((p) => (
            <ProductCard key={p.id} product={p} variant="home" onSelect={onSelectProduct} />
          ))}
        </div>
      </section>
    </>
  );
}

interface CatalogViewProps {
  category: ProductCategory;
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

export function CatalogView({ category, products, onSelectProduct }: CatalogViewProps) {
  const categoryProducts = products.filter((p) => p.category === category);

  return (
    <section className="container">
      <div className="section-header">
        <div>
          <div className="product-sub">Zouqee Collection</div>
          <h2>{category === 'women' ? "Women's Wear" : "Men's Wear"}</h2>
        </div>
        <span style={{ color: 'var(--text-grey)', fontSize: '0.9rem' }}>
          {categoryProducts.length} Pieces
        </span>
      </div>

      <div className="product-grid">
        {categoryProducts.map((p) => (
          <ProductCard key={p.id} product={p} variant="catalog" onSelect={onSelectProduct} />
        ))}
      </div>
    </section>
  );
}

interface AboutViewProps {
  products: Product[];
  onNavigate: (route: AppRoute) => void;
}

export function AboutView({ products, onNavigate }: AboutViewProps) {
  const showcaseProduct = products[0];

  return (
    <>
      <section className="hero" style={{ backgroundColor: '#111111', color: '#ffffff' }}>
        <div className="container" style={{ padding: '64px 24px' }}>
          <div className="hero-tag" style={{ color: '#b5b5b5' }}>
            Our Story
          </div>
          <h1 style={{ fontSize: '2.6rem', marginBottom: '16px', fontWeight: 700 }}>
            About Zouqee
          </h1>
          <p style={{ color: '#d4d4d4', maxWidth: '680px', fontSize: '1.05rem' }}>
            Zouqee is a contemporary clothing house built on understated luxury, breathable natural
            fabrics, and refined tailoring for both men and women.
          </p>
        </div>
      </section>

      <section className="container">
        <div className="detail-grid">
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '14px' }}>
              Crafted for Everyday Elegance
            </h2>
            <p style={{ color: 'var(--text-grey)', marginBottom: '16px' }}>
              Inspired by heritage South Asian textiles and modern monochrome aesthetics, Zouqee
              bridges traditional silhouettes&mdash;from Farshi kurtas and embroidered organza to
              crisp Irish linen and minimalist co-ord sets&mdash;with clean contemporary cuts.
            </p>
            <p style={{ color: 'var(--text-grey)', marginBottom: '24px' }}>
              Every piece is thoughtfully finished for comfort, durability, and effortless styling
              across casual, festive, and formal occasions.
            </p>
            <div className="btn-group">
              <button
                type="button"
                onClick={() => onNavigate('women')}
                className="btn btn-primary"
              >
                Explore Women&apos;s
              </button>
              <button
                type="button"
                onClick={() => onNavigate('men')}
                className="btn btn-outline"
              >
                Explore Men&apos;s
              </button>
            </div>
          </div>

          <div
            style={{
              width: '100%',
              height: '520px',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
              overflow: 'hidden',
            }}
          >
            {showcaseProduct && (
              <ProductMedia imageUrl={showcaseProduct.imageUrl} name="Zouqee Craftsmanship" />
            )}
          </div>
        </div>
      </section>
    </>
  );
}

interface ProductDetailViewProps {
  product: Product;
  user: User | null;
  deliveryLocation: string;
  onChangeLocation: (location: string) => void;
  onAddToCart: (product: Product, size: string, quantity: number, buyNow: boolean) => void;
  onBack: () => void;
}

export function ProductDetailView({
  product,
  user,
  deliveryLocation,
  onChangeLocation,
  onAddToCart,
}: ProductDetailViewProps) {
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'M');
  const [quantity, setQuantity] = useState(1);
  const [showLocForm, setShowLocForm] = useState(false);

  const finalPrice = discountedPrice(product.price, product.discountPercent);
  const isStaff = user && user.role !== 'customer';

  return (
    <section className="container">
      <div className="pdp-grid">
        {/* Left: Product Image */}
        <div
          style={{
            width: '100%',
            height: '480px',
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border)',
            overflow: 'hidden',
          }}
        >
          <ProductMedia imageUrl={product.imageUrl} name={product.name} />
        </div>

        {/* Center: Details, Price, Size, Quantity, Buy Now & Add to Cart */}
        <div>
          <div className="product-sub">
            {product.category.toUpperCase()} &bull; {product.subcategory}
          </div>
          <h1 style={{ fontSize: '1.55rem', fontWeight: 700, lineHeight: 1.3, margin: '6px 0 10px' }}>
            {product.name}
          </h1>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-grey)', marginBottom: '14px' }}>
            Brand: <strong>Zouqee</strong> &nbsp;|&nbsp; &#9733;&#9733;&#9733;&#9733;&#9734; (4.8)
          </div>

          <div
            style={{
              padding: '14px 0',
              borderTop: '1px solid var(--border)',
              borderBottom: '1px solid var(--border)',
              marginBottom: '18px',
            }}
          >
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-black)' }}>
              {formatPKR(finalPrice)}
            </div>
            {product.discountPercent > 0 && (
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                <span style={{ textDecoration: 'line-through' }}>{formatPKR(product.price)}</span>
                <span className="badge dark" style={{ marginLeft: '8px' }}>
                  -{product.discountPercent}%
                </span>
              </div>
            )}
          </div>

          <p style={{ color: 'var(--text-grey)', fontSize: '0.92rem', marginBottom: '20px' }}>
            {product.description}
          </p>

          {!isStaff ? (
            <div>
              <div className="form-group">
                <label htmlFor="pdp-size">Size</label>
                <select
                  id="pdp-size"
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                  style={{ maxWidth: '180px' }}
                >
                  {product.sizes.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Quantity</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    style={{
                      width: '34px',
                      height: '34px',
                      border: '1px solid var(--border)',
                      background: '#f5f5f5',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    min={1}
                    max={10}
                    onChange={(e) =>
                      setQuantity(Math.max(1, Math.min(10, Number(e.target.value) || 1)))
                    }
                    style={{ width: '60px', textAlign: 'center', padding: '6px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    style={{
                      width: '34px',
                      height: '34px',
                      border: '1px solid var(--border)',
                      background: '#f5f5f5',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    +
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                  marginTop: '20px',
                }}
              >
                <button
                  type="button"
                  onClick={() => onAddToCart(product, selectedSize, quantity, true)}
                  className="btn btn-outline"
                  style={{ textAlign: 'center' }}
                >
                  Buy Now
                </button>
                <button
                  type="button"
                  onClick={() => onAddToCart(product, selectedSize, quantity, false)}
                  className="btn btn-primary"
                  style={{ textAlign: 'center' }}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: '16px',
                background: 'var(--bg-light)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
              }}
            >
              <p style={{ fontSize: '0.9rem', color: 'var(--text-grey)' }}>
                Signed in as {user.role.toUpperCase()}. Switch to a Customer account to place
                orders.
              </p>
            </div>
          )}
        </div>

        {/* Right: Daraz-style Delivery Options & Return/Warranty */}
        <div
          style={{
            background: 'var(--bg-light)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '18px',
            fontSize: '0.88rem',
          }}
        >
          <div
            style={{
              fontSize: '0.78rem',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-grey)',
              marginBottom: '10px',
            }}
          >
            Delivery Options
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '10px',
              paddingBottom: '12px',
              borderBottom: '1px solid var(--border)',
              marginBottom: '12px',
            }}
          >
            <div>
              <strong>&#128205; {deliveryLocation}</strong>
            </div>
            <button
              type="button"
              onClick={() => setShowLocForm((v) => !v)}
              style={{
                background: 'none',
                border: 'none',
                color: '#111',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline',
                fontSize: '0.78rem',
              }}
            >
              CHANGE
            </button>
          </div>

          {showLocForm && (
            <div style={{ marginBottom: '14px' }}>
              <select
                value={deliveryLocation}
                onChange={(e) => {
                  onChangeLocation(e.target.value);
                  setShowLocForm(false);
                }}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '1px solid var(--border)',
                  borderRadius: '4px',
                  backgroundColor: '#fff',
                }}
              >
                {DELIVERY_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <div>
              <strong>Standard Delivery</strong>
              <br />
              <span style={{ color: 'var(--text-grey)', fontSize: '0.8rem' }}>
                Guaranteed in 2-4 days
              </span>
            </div>
            <strong>PKR 145</strong>
          </div>

          <div
            style={{
              background: '#fff',
              border: '1px solid var(--border)',
              padding: '8px 10px',
              borderRadius: '4px',
              fontSize: '0.8rem',
              color: 'var(--text-grey)',
              marginBottom: '12px',
            }}
          >
            Spend at least <strong>PKR 5,000</strong> to enjoy <strong>Free Shipping</strong>.
          </div>

          <div
            style={{
              paddingBottom: '12px',
              borderBottom: '1px solid var(--border)',
              marginBottom: '12px',
            }}
          >
            &#128181; <strong>Cash on Delivery Available</strong>
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-grey)',
              marginBottom: '8px',
            }}
          >
            Return &amp; Service
          </div>
          <div style={{ color: 'var(--text-grey)', lineHeight: 1.8 }}>
            &#10003; Change of Mind Accepted
            <br />
            &#10003; 14 Days Easy Return
            <br />
            &#10003; 100% Authentic Zouqee Apparel
          </div>
        </div>
      </div>
    </section>
  );
}
