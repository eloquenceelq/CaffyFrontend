import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from './api/client';
import { AuthModal } from './components/AuthModal';
import { useAuth } from './context/AuthContext';
import { useCart } from './context/CartContext';
import type { MenuItem, Order } from './types/api';

export function App() {
  const { user, loading: authLoading, logout } = useAuth();
  const {
    items: cartItems,
    totalPrice,
    totalCount,
    addToCart,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const canManageMenu = Boolean(user);

  const [tab, setTab] = useState<'menu' | 'orders'>('menu');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');

  const loadMenu = useCallback(async () => {
    try {
      setMenu(await api.getMenu());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося завантажити меню');
    }
  }, []);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    try {
      setOrders(await api.getOrders());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не вдалося завантажити замовлення';
      setError(msg);
      if (msg.includes('401')) logout();
    }
  }, [user, logout]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCheckout = async () => {
    if (!user) {
      setShowCart(false);
      setShowAuth(true);
      return;
    }
    setError(null);
    setSuccess(null);
    setCheckingOut(true);

    let createdCount = 0;
    try {
      for (const ci of [...cartItems]) {
        await api.createOrder({ menu_item_id: ci.item.id, quantity: ci.quantity });
        removeFromCart(ci.item.id);
        createdCount += 1;
      }
      setShowCart(false);
      setSuccess(`Оформлено позицій: ${createdCount}`);
      await loadOrders();
      setTab('orders');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Помилка оформлення замовлення';
      setError(
        createdCount > 0
          ? `Створено позицій: ${createdCount}, але далі сталася помилка: ${msg}`
          : msg
      );
      await loadOrders();
    } finally {
      setCheckingOut(false);
    }
  };

  const handleAddMenuItem = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const price = Number(newPrice);
    if (!newTitle.trim() || Number.isNaN(price) || price <= 0) {
      setError('Вкажіть коректну назву та ціну (> 0).');
      return;
    }
    try {
      await api.createMenuItem({ title: newTitle.trim(), price });
      setNewTitle('');
      setNewPrice('');
      await loadMenu();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося додати позицію');
    }
  };

  const handleDeleteMenuItem = async (id: number) => {
    setError(null);
    try {
      await api.deleteMenuItem(id);
      await loadMenu();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося видалити позицію');
    }
  };

  const menuTitleById = (id: number) =>
    menu.find((m) => m.id === id)?.title ?? `Позиція #${id}`;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <h1 className="text-xl font-bold text-amber-800">Coffee Shop</h1>
            <nav className="flex gap-2">
              <button
                onClick={() => setTab('menu')}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  tab === 'menu' ? 'bg-amber-100 text-amber-900' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                Меню
              </button>
              <button
                onClick={() => setTab('orders')}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  tab === 'orders' ? 'bg-amber-100 text-amber-900' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                Мої замовлення
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCart(true)}
              className="rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium hover:bg-stone-200"
            >
              Кошик ({totalCount})
            </button>

            {authLoading ? null : user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-sm text-stone-600 sm:inline">
                  {user.full_name} ({user.role})
                </span>
                <button
                  onClick={logout}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100"
                >
                  Вийти
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuth(true)}
                className="rounded-lg bg-amber-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-amber-800"
              >
                Увійти
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="font-bold">✕</button>
          </div>
        )}
        {success && (
          <div className="mb-4 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <span>{success}</span>
            <button onClick={() => setSuccess(null)} className="font-bold">✕</button>
          </div>
        )}

        {tab === 'menu' && (
          <div className="space-y-6">
            {canManageMenu && (
              <form
                onSubmit={handleAddMenuItem}
                className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4"
              >
                <div className="min-w-[200px] flex-1">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Новий напій / позиція
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Наприклад, Капучино"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
                  />
                </div>
                <div className="w-32">
                  <label className="mb-1 block text-xs font-medium text-stone-600">Ціна (грн)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="85"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
                >
                  Додати
                </button>
              </form>
            )}

            {menu.length === 0 ? (
              <p className="text-center text-stone-500">Меню порожнє.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {menu.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <h3 className="text-lg font-semibold text-stone-900">{item.title}</h3>
                      <p className="mt-1 font-bold text-amber-800">{item.price.toFixed(2)} грн</p>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        onClick={() => addToCart(item)}
                        className="flex-1 rounded-lg bg-amber-700 py-2 text-sm font-medium text-white hover:bg-amber-800"
                      >
                        В кошик
                      </button>
                      {canManageMenu && (
                        <button
                          onClick={() => handleDeleteMenuItem(item.id)}
                          className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                          title="Видалити позицію"
                        >
                          Видалити
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div>
            {!user ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
                <p className="mb-4 text-stone-600">Увійдіть, щоб переглянути історію замовлень.</p>
                <button
                  onClick={() => setShowAuth(true)}
                  className="rounded-lg bg-amber-700 px-5 py-2 text-sm font-medium text-white hover:bg-amber-800"
                >
                  Увійти
                </button>
              </div>
            ) : orders.length === 0 ? (
              <p className="text-center text-stone-500">Замовлень ще немає.</p>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-5 py-4"
                  >
                    <div>
                      <p className="font-semibold text-stone-900">
                        Замовлення #{order.id}: {menuTitleById(order.menu_item_id)}
                      </p>
                      <p className="text-sm text-stone-500">Кількість: {order.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {showCart && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-sm flex-col bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">Кошик</h2>
              <button onClick={() => setShowCart(false)} className="text-stone-400 hover:text-stone-700">
                ✕
              </button>
            </div>

            {cartItems.length === 0 ? (
              <p className="flex-1 text-center text-stone-500">Кошик порожній.</p>
            ) : (
              <div className="flex-1 space-y-3 overflow-y-auto">
                {cartItems.map(({ item, quantity }) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200 p-3"
                  >
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-xs text-stone-500">{item.price.toFixed(2)} грн / шт</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.id, quantity - 1)}
                        className="h-7 w-7 rounded bg-stone-100 font-bold hover:bg-stone-200"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm">{quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, quantity + 1)}
                        className="h-7 w-7 rounded bg-stone-100 font-bold hover:bg-stone-200"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 border-t pt-4">
              <div className="mb-3 flex justify-between font-bold">
                <span>Разом:</span>
                <span>{totalPrice.toFixed(2)} грн</span>
              </div>
              <button
                onClick={handleCheckout}
                disabled={cartItems.length === 0 || checkingOut}
                className="w-full rounded-lg bg-amber-700 py-2.5 font-medium text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {checkingOut ? 'Оформлення...' : 'Оформити замовлення'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default App;