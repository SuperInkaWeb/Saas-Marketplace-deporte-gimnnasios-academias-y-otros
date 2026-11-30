import React, { useState, useEffect } from 'react';
import api from '../../api/api-client';
import { useAuth } from '../../context/auth-context';
import { 
  ShoppingBag, 
  ShoppingCart, 
  Plus, 
  Search,
  Loader2,
  CheckCircle2,
  Package,
  X,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AddProductModal } from '../../components/marketplace/AddProductModal';
import type { ApiError } from '../../types/api';
import type { Product } from '../../types/gym';
import type { User } from '../../context/auth-context';

// Producto en el carrito del marketplace (aquí la cantidad se llama quantity)
type MarketCartItem = Product & { quantity: number };

const ProductCard: React.FC<{
  product: Product;
  onAddToCart: (p: Product) => void;
  onEdit?: (p: Product) => void;
  onDelete?: (id: string) => void;
  user: User | null;
}> = ({ product, onAddToCart, onEdit, onDelete, user }) => {
  const isOwner = user?.id === product.gym?.ownerId;

  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="glass-card overflow-hidden border-white/5 hover:border-secondary/30 transition-all group relative flex flex-col h-full"
    >
      {isOwner && (
        <div className="absolute top-3 left-3 z-30 flex gap-2">
          {onEdit && (
            <button 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEdit(product); }}
              className="bg-slate-800/80 hover:bg-slate-700 text-white p-2 rounded-xl transition-all shadow-lg active:scale-95 border border-white/10"
              title="Editar"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
            </button>
          )}
          {onDelete && (
            <button 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(product.id); }}
              className="bg-red-500/80 hover:bg-red-500 text-white p-2 rounded-xl transition-all shadow-lg active:scale-95 border border-white/10"
              title="Eliminar"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <div className="h-48 bg-slate-800 relative overflow-hidden flex items-center justify-center">
      {product.imageUrl ? (
        <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
      ) : (
        <ShoppingBag className="w-12 h-12 text-slate-700" />
      )}
      <div className="absolute top-3 right-3">
        <span className="bg-secondary/80 text-white text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider backdrop-blur-sm">
          {product.category || 'Deportes'}
        </span>
      </div>
    </div>
    
    <div className="p-5 flex flex-col justify-between flex-grow">
      <div>
        <h3 className="text-lg font-bold text-white mb-0.5 line-clamp-1">{product.name}</h3>
        {product.gym?.name && (
          <span className="text-secondary-light text-[11px] font-bold block mb-3 font-mono tracking-wide uppercase">
            🏪 {product.gym.name}
          </span>
        )}
        <p className="text-slate-500 text-xs mb-4 line-clamp-2">{product.description || 'Sin descripción.'}</p>
      </div>
      
      <div className="flex items-center justify-between mt-auto">
        <span className="text-xl font-extrabold text-white">${Number(product.price).toFixed(2)}</span>
        {!isOwner && (
          <button 
            onClick={() => onAddToCart(product)}
            className="bg-secondary hover:bg-secondary-dark p-2.5 rounded-xl transition-all shadow-lg shadow-secondary/20 active:scale-95"
          >
            <ShoppingCart className="w-5 h-5 text-white" />
          </button>
        )}
      </div>
    </div>
  </motion.div>
  );
};

export const MarketplacePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<MarketCartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [message, setMessage] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchProducts = async () => {
    try {
      const { data } = await api.get('/marketplace/products');
      setProducts(data);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga de datos desde la API al montar la pantalla
    fetchProducts();
  }, []);

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm("¿Seguro que deseas eliminar este producto permanentemente?")) return;
    try {
      await api.delete(`/marketplace/products/${id}`);
      setMessage('¡Producto eliminado correctamente!');
      fetchProducts();
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage((err as ApiError).response?.data?.message || 'Error al eliminar el producto');
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

const handleCheckoutClick = async () => {
  if (cart.length === 0 || checkingOut) return;
  setCheckingOut(true);
  try {
    // Solo se envían ids y cantidades; el precio lo calcula el backend
    const { data } = await api.post('/payments/mercadopago/order-checkout', {
      items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
    });
    window.location.href = data.checkoutUrl;
  } catch (err) {
    const msg = (err as ApiError).response?.data?.message;
    alert(Array.isArray(msg) ? msg.join('\n') : msg || 'No se pudo iniciar el pago.');
    setCheckingOut(false);
  }
};

  const uniqueCategories = Array.from(new Set(products.map(p => p.category || 'Deportes')));
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || (p.category || 'Deportes') === selectedCategory;
    return matchesSearch && matchesCategory;
  });
  // price puede llegar como texto ("49.90"); la multiplicación lo convierte a número.
  const cartTotal = cart.reduce((sum, item) => sum + (item.price as number) * item.quantity, 0);

  return (
    <div className="space-y-8 relative">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Marketplace</h1>
          <p className="text-slate-400 mt-1">Equípate con los mejores productos deportivos.</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setIsCartOpen(true)}
            className="glass-card px-4 py-2 flex items-center gap-2 hover:bg-white/10 relative"
          >
            <ShoppingCart className="w-5 h-5 text-secondary-light" />
            <span className="hidden sm:inline">Carrito</span>
            {cart.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-accent text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center animate-bounce">
                {cart.length}
              </span>
            )}
          </button>
          {(user?.role === 'GYM_OWNER' || user?.role === 'TRAINER' || user?.role === 'ADMIN') && (
            <button 
              onClick={() => setIsAddProductOpen(true)}
              className="btn-secondary flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Vender</span>
            </button>
          )}
        </div>
      </header>

      {/* Search */}
      <div className="flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-500 w-5 h-5" />
          <input 
            type="text"
            placeholder="Buscar equipamiento, suplementos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white/5 border-white/10 focus:border-secondary-light w-full py-4 pr-4 pl-12 border rounded-2xl text-white outline-none transition-all"
          />
        </div>
        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border ${
              selectedCategory === 'ALL' 
                ? 'bg-secondary/20 border-secondary-light text-secondary-light' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            Todas las categorías
          </button>
          {uniqueCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border ${
                selectedCategory === cat 
                  ? 'bg-secondary/20 border-secondary-light text-secondary-light' 
                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-green-500/10 border border-green-500/20 p-4 rounded-xl text-green-400 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" /> {message}
        </motion.div>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="text-secondary w-12 h-12 animate-spin" />
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map(p => (
            <ProductCard 
              key={p.id} 
              product={p} 
              onAddToCart={addToCart} 
              onEdit={setEditingProduct}
              onDelete={handleDeleteProduct}
              user={user}
            />
          ))}
        </div>
      ) : (
        <div className="glass-card p-20 flex flex-col items-center justify-center text-center">
          <Package className="text-slate-700 w-16 h-16 mb-4" />
          <h2 className="text-white font-bold text-xl">No hay productos disponibles</h2>
        </div>
      )}

      {/* Shopping Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />
            <motion.aside 
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              className="fixed inset-y-0 right-0 w-80 bg-slate-900 border-l border-white/10 z-[60] p-6 shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-secondary-light" /> Carrito
                </h2>
                <button onClick={() => setIsCartOpen(false)} className="text-slate-500 hover:text-white"><X /></button>
              </div>

              <div className="flex-grow space-y-4 overflow-y-auto pr-2">
                {cart.length === 0 ? (
                  <p className="text-slate-500 text-center mt-20">Tu carrito está vacío.</p>
                ) : cart.map(item => (
                  <div key={item.id} className="flex gap-4 items-center bg-white/5 p-3 rounded-xl border border-white/5">
                    <div className="w-12 h-12 rounded-lg bg-slate-800 flex-shrink-0"></div>
                    <div className="flex-grow min-w-0">
                      <h4 className="text-white text-sm font-bold truncate">{item.name}</h4>
                      <p className="text-slate-400 text-xs">{item.quantity} x ${item.price}</p>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="text-red-400/60 hover:text-red-400"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 space-y-4">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Total estimado</span>
                  <span className="text-xl font-bold text-white">${cartTotal.toFixed(2)}</span>
                </div>
                <button
                  onClick={handleCheckoutClick}
                  disabled={cart.length === 0 || checkingOut}
                  className="btn-secondary w-full py-3"
                  >
               {checkingOut ? 'Redirigiendo a Mercado Pago...' : 'Pagar Pedido'}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>


      <AddProductModal 
        isOpen={isAddProductOpen || !!editingProduct}
        initialData={editingProduct}
        onClose={() => { setIsAddProductOpen(false); setEditingProduct(null); }}
        onSuccess={() => {
          fetchProducts();
          setMessage(editingProduct ? '¡Producto editado exitosamente!' : '¡Producto añadido exitosamente a la tienda!');
          setTimeout(() => setMessage(null), 3500);
          setEditingProduct(null);
        }}
      />
    </div>
  );
};

export default MarketplacePage;

