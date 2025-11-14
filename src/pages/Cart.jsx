import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  selectCartItems,
  selectCartTotalPrice,
  removeItem,
  updateQuantity,
  clearCart,
} from '../store/slices/cartSlice';
import { cardInfoAPI, orderAPI } from '../services/api';
import '../styles/Cart.css';
import {
  TrashIcon,
  PlusIcon,
  MinusIcon,
  BagIcon,
  CardIcon,
  CashIcon,
} from '../components/Icons';

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector(selectCartItems);
  const cartTotalPrice = useSelector(selectCartTotalPrice);
  const { user } = useSelector((state) => state.auth);

  const [cards, setCards] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (user?.id) {
      cardInfoAPI.getCardInfo(user.id)
        .then(response => setCards(response.data))
        .catch(err => console.error("Не удалось загрузить карты:", err));
    }
  }, [user]);

  if (cartItems.length === 0) {
    return (
      <div className="cart-empty-container">
        <div className="cart-empty-content">
          <div className="cart-empty-icon"><BagIcon /></div>
          <h2>Корзина пуста</h2>
          <p>Добавьте товары из каталога, чтобы начать покупки</p>
          <button className="btn btn-primary" onClick={() => navigate('/catalog')}>
            Перейти в каталог
          </button>
        </div>
      </div>
    );
  }

  const handlePayment = async () => {
    if (!user) {
      alert('Необходимо войти в аккаунт');
      navigate('/login');
      return;
    }
    if (!paymentMethod) {
      alert('Выберите способ оплаты');
      return;
    }

    setIsProcessing(true);

    const orderItemsDto = cartItems.map(item => ({
      itemId: item.product.id,
      quantity: item.quantity
    }));

    const createOrderRequestDto = {
      userId: user.id,
      orderItems: orderItemsDto
    };

    try {
      await orderAPI.create(createOrderRequestDto);

      dispatch(clearCart());

      navigate('/');

    } catch (err) {
      console.error("Ошибка создания заказа:", err);
      alert('Ошибка создания заказа. Попробуйте снова.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="cart-container">
      <h1>Корзина</h1>
      <div className="cart-grid">

        <div className="cart-items-list">
          {cartItems.map((item) => (
            <div className="cart-item-card" key={item.product.id}>
              <div className="cart-item-image">
              </div>
              <div className="cart-item-details">
                <div className="cart-item-header">
                  <h3>{item.product.name}</h3>
                  <button
                    className="btn-icon"
                    onClick={() => dispatch(removeItem(item.product.id))}
                  >
                    <TrashIcon />
                  </button>
                </div>
                <div className="cart-item-footer">
                  <div className="quantity-control">
                    <button
                      className="btn-quantity"
                      onClick={() => dispatch(updateQuantity({ id: item.product.id, quantity: item.quantity - 1 }))}
                    >
                      <MinusIcon />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      className="btn-quantity"
                      onClick={() => dispatch(updateQuantity({ id: item.product.id, quantity: item.quantity + 1 }))}
                    >
                      <PlusIcon />
                    </button>
                  </div>
                  <span className="cart-item-price">
                    {(item.product.price * item.quantity).toLocaleString('ru-RU')} ₽
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="cart-summary-wrapper">
          <div className="cart-summary">
            <h3>Оформление заказа</h3>
            <div className="separator"></div>
            <div className="summary-row">
              <span className="text-muted">Товары ({cartItems.reduce((acc, item) => acc + item.quantity, 0)})</span>
              <span className="text-muted">{cartTotalPrice.toLocaleString('ru-RU')} ₽</span>
            </div>
            <div className="separator"></div>
            <div className="summary-row total">
              <span>Итого</span>
              <span className="total-price">{cartTotalPrice.toLocaleString('ru-RU')} ₽</span>
            </div>
            <div className="separator"></div>

            <div className="payment-options">
              <label className="payment-label">Способ оплаты</label>
              {cards.length === 0 ? (
                <p className="text-muted">Нет доступных карт для оплаты</p>
              ) : (
                <div className="radio-group">
                  {cards.map((card) => (
                    <div className="radio-item" key={card.id}>
                      <input
                        type="radio"
                        id={`card-${card.id}`}
                        name="paymentMethod"
                        value={`card-${card.id}`}
                        checked={paymentMethod === `card-${card.id}`}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      />
                      <label htmlFor={`card-${card.id}`}>
                        <CardIcon />
                        <span>**** {card.number.slice(-4)}</span>
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              className="btn btn-primary"
              onClick={handlePayment}
              disabled={isProcessing || !paymentMethod}
            >
              {isProcessing ? 'Обработка...' : 'Оплатить'}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => navigate('/catalog')}
            >
              Продолжить покупки
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
