export default function Footer() {
  return (
    <footer style={{ background: '#0f0f0f' }} className="text-gray-400 py-10 mt-auto">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <div className="font-black text-2xl mb-2" style={{ color: '#ffd700' }}>足霸</div>
            <p className="text-sm text-gray-500">每一步都是霸氣的宣言</p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-3 text-sm">快速連結</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/products" className="hover:text-white transition-colors">全部商品</a></li>
              <li><a href="/order" className="hover:text-white transition-colors">訂單查詢</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-3 text-sm">客服</h4>
            <a href="https://line.me/R/ti/p/" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm hover:text-white transition-colors">
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: '#06c755' }}>L</span>
              LINE 聯繫客服
            </a>
          </div>
        </div>
        <div className="border-t border-gray-800 pt-6 text-xs text-gray-600 text-center">
          © 2026 足霸. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
