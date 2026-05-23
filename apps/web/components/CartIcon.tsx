'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function CartIcon() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const updateCount = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('zuba_cart') || '[]')
        const total = cart.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0)
        setCount(total)
      } catch { setCount(0) }
    }
    updateCount()
    window.addEventListener('cart_updated', updateCount)
    return () => window.removeEventListener('cart_updated', updateCount)
  }, [])

  return (
    <Link href="/cart" className="relative p-2 text-white hover:text-yellow-400 transition-colors">
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
      </svg>
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 text-black text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center"
          style={{ background: '#ff6b35', fontSize: '10px' }}>
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
