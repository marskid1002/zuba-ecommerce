'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Product {
  id: string; name: string; price: number; cover_image?: string; sales_count: number
}
interface Banner {
  id: string; r2_key: string; link_url?: string
}

function HeroBanner({ banners }: { banners: Banner[] }) {
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    if (banners.length <= 1) return
    const t = setInterval(() => setCurrent(p => (p + 1) % banners.length), 4000)
    return () => clearInterval(t)
  }, [banners.length])

  return (
    <div className="relative w-full overflow-hidden bg-black" style={{ height: 'clamp(220px, 40vw, 460px)' }}>
      {banners.length === 0 ? (
        <div className="w-full h-full flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a2e 50%, #0f0f0f 100%)' }}>
          <div className="text-center text-white fade-in">
            <div className="font-black tracking-widest mb-2"
              style={{ fontSize: 'clamp(48px, 12vw, 96px)', color: '#ffd700', textShadow: '0 0 40px rgba(255,215,0,0.5)' }}>
              足霸
            </div>
            <p className="text-gray-300 tracking-widest text-sm md:text-lg">每一步都是霸氣的宣言</p>
          </div>
        </div>
      ) : (
        <>
          <div className="carousel-track h-full" style={{ transform: `translateX(-${current * 100}%)` }}>
            {banners.map(b => (
              <div key={b.id} className="min-w-full h-full">
                <img src={`/api/images/${b.r2_key}`} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
          {banners.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {banners.map((_, i) => (
                <button key={i} onClick={() => setCurrent(i)}
                  className="h-2 rounded-full transition-all duration-300"
                  style={{ width: i === current ? '24px' : '8px', background: i === current ? '#ffd700' : 'rgba(255,255,255,0.5)' }} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.id}`}
      className="block bg-white rounded-2xl overflow-hidden border border-gray-100 hover-lift">
      <div className="relative bg-gray-50 overflow-hidden" style={{ aspectRatio: '1' }}>
        {product.cover_image
          ? <img src={`/api/images/${product.cover_image}`} alt={product.name} className="w-full h-full object-cover transition-transform duration-500 hover:scale-110" />
          : <div className="w-full h-full flex items-center justify-center text-5xl">👟</div>}
        {product.sales_count > 10 && (
          <span className="absolute top-2 left-2 text-xs font-bold px-2 py-1 rounded-full text-black" style={{ background: '#ffd700' }}>熱賣</span>
        )}
      </div>
      <div className="p-3 md:p-4">
        <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 mb-2">{product.name}</h3>
        <div className="flex items-center justify-between">
          <span className="text-lg md:text-xl font-black" style={{ color: '#ff6b35' }}>NT$ {product.price.toLocaleString()}</span>
          <span className="text-xs text-gray-400">已售{product.sales_count}</span>
        </div>
      </div>
    </Link>
  )
}

const Skeleton = () => (
  <div className="rounded-2xl overflow-hidden border border-gray-100">
    <div className="skeleton" style={{ aspectRatio: '1' }} />
    <div className="p-4 space-y-2"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-5 w-1/2" /></div>
  </div>
)

export default function HomePage() {
  const [banners, setBanners] = useState<Banner[]>([])
  const [newProds, setNewProds] = useState<Product[]>([])
  const [hotProds, setHotProds] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/banners').then(r => r.json()).catch(() => ({ data: [] })),
      fetch('/api/v1/products?sort=latest&limit=8').then(r => r.json()).catch(() => ({ data: [] })),
      fetch('/api/v1/products?sort=hot&limit=8').then(r => r.json()).catch(() => ({ data: [] })),
    ]).then(([b, n, h]) => {
      setBanners(b.data ?? [])
      setNewProds(n.data ?? [])
      setHotProds(h.data ?? [])
    }).finally(() => setLoading(false))
  }, [])

  return (
    <main className="min-h-screen">
      <HeroBanner banners={banners} />

      {/* 新品 */}
      <section className="max-w-7xl mx-auto px-4 py-10 fade-in">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl md:text-2xl font-black">
            <span className="border-b-4 pb-1" style={{ borderColor: '#ff6b35' }}>🆕 新品上架</span>
          </h2>
          <Link href="/products" className="text-sm font-medium hover:underline" style={{ color: '#ff6b35' }}>查看全部 →</Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {loading ? [...Array(8)].map((_, i) => <Skeleton key={i} />) : newProds.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* 熱銷 */}
      <section className="py-10 fade-in" style={{ background: 'linear-gradient(135deg, #0f0f0f, #1a1a2e)' }}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl md:text-2xl font-black text-white">
              <span className="border-b-4 pb-1" style={{ borderColor: '#ffd700' }}>🔥 熱銷排行</span>
            </h2>
            <Link href="/products?sort=hot" className="text-sm font-medium" style={{ color: '#ffd700' }}>查看全部 →</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {loading ? [...Array(8)].map((_, i) => <Skeleton key={i} />) : hotProds.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* 訂單查詢 CTA */}
      <section className="py-12 text-center fade-in" style={{ background: 'linear-gradient(90deg, #ff6b35, #ff8c5a)' }}>
        <h2 className="text-2xl font-black text-white mb-2">想查詢訂單狀態？</h2>
        <p className="text-orange-100 mb-6 text-sm">輸入手機號碼或訂單編號，即時掌握出貨進度</p>
        <Link href="/order" className="inline-block bg-white font-bold px-8 py-3 rounded-full btn-press hover:shadow-xl transition-shadow"
          style={{ color: '#ff6b35' }}>立刻查詢 →</Link>
      </section>

      {/* LINE 浮動按鈕 */}
      <a href="https://line.me/R/ti/p/" target="_blank" rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform btn-press"
        style={{ background: '#06c755' }}>
        <svg viewBox="0 0 24 24" className="w-8 h-8 fill-white">
          <path d="M12 2C6.48 2 2 5.92 2 10.72c0 3.2 1.76 6.02 4.45 7.72-.1.38-.66 2.38-.69 2.56-.04.22.08.44.28.55.1.06.21.09.31.09.13 0 .25-.04.36-.11l3.12-1.87c.72.13 1.45.19 2.17.19 5.52 0 10-3.92 10-8.72C22 5.92 17.52 2 12 2z"/>
        </svg>
      </a>
    </main>
  )
}
