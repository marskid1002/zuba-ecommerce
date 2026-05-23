'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import CartIcon from './CartIcon'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className="sticky top-0 z-40 transition-all duration-300"
      style={{
        background: scrolled ? 'rgba(15,15,15,0.97)' : '#0f0f0f',
        backdropFilter: scrolled ? 'blur(12px)' : 'none',
        boxShadow: scrolled ? '0 2px 20px rgba(0,0,0,0.3)' : 'none'
      }}>
      <nav className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <span className="font-black text-2xl tracking-widest transition-colors group-hover:opacity-80"
            style={{ color: '#ffd700' }}>足霸</span>
        </Link>

        {/* 桌機選單 */}
        <div className="hidden md:flex items-center gap-8">
          <Link href="/products" className="text-gray-300 hover:text-white text-sm font-medium transition-colors">全部商品</Link>
          <Link href="/order" className="text-gray-300 hover:text-white text-sm font-medium transition-colors">訂單查詢</Link>
        </div>

        {/* 右側操作 */}
        <div className="flex items-center gap-3">
          <CartIcon />
          {/* 手機 Hamburger */}
          <button className="md:hidden text-white p-1" onClick={() => setMenuOpen(!menuOpen)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>}
            </svg>
          </button>
        </div>
      </nav>

      {/* 手機選單 */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-800" style={{ background: '#0f0f0f' }}>
          <div className="px-4 py-4 space-y-3">
            <Link href="/products" className="block text-gray-300 py-2 border-b border-gray-800" onClick={() => setMenuOpen(false)}>全部商品</Link>
            <Link href="/order" className="block text-gray-300 py-2" onClick={() => setMenuOpen(false)}>訂單查詢</Link>
          </div>
        </div>
      )}
    </header>
  )
}
