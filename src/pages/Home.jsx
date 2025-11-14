import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { cardInfoAPI, orderAPI, paymentAPI } from '../services/api';
import '../styles/Home.css';
import {
  TrashIcon,
  CardIcon,
  UserIcon,
  EditIcon
} from '../components/Icons';

const Home = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('profile');
  const [cards, setCards] = useState([]);
  const [cardLoading, setCardLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [orders, setOrders] = useState([]);

  const [payments, setPayments] = useState(new Map());

  const [ordersLoading, setOrdersLoading] = useState(false);
  const [newCard, setNewCard] = useState({
    number: '',
    holder: '',
    expirationDate: '',
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editingCardId, setEditingCardId] = useState(null);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (user?.id) {
      fetchCards();
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'orders' && user?.email && user?.id) {
      setOrdersLoading(true);

      const fetchOrders = orderAPI.getByUserEmail(user.email);
      const fetchPayments = paymentAPI.getAllPayments(null, user.id, null);

      Promise.all([fetchOrders, fetchPayments])
        .then(([ordersResponse, paymentsResponse]) => {

          const sortedOrders = ordersResponse.data.sort((a, b) =>
            new Date(b.order.creationDate) - new Date(a.order.creationDate)
          );
          setOrders(sortedOrders);

          const paymentMap = new Map();
          paymentsResponse.data.forEach(payment => {
            paymentMap.set(payment.orderId, payment.paymentAmount);
          });
          setPayments(paymentMap);

        })
        .catch(err => console.error("Не удалось загрузить заказы или платежи:", err))
        .finally(() => setOrdersLoading(false));
    }
  }, [activeTab, user]);

  const fetchCards = async () => {
    if (!user?.id) return;
    setCardLoading(true);
    try {
      const response = await cardInfoAPI.getCardInfo(user.id);
      setCards(response.data);
    } catch (error) {
      console.error('Ошибка загрузки карт:', error);
    } finally {
      setCardLoading(false);
    }
  };
  const handleAddCard = async (e) => {
    e.preventDefault();
    try {
      const cardInfoRequestDto = {
        number: newCard.number,
        holder: newCard.holder.toUpperCase(),
        expirationDate: newCard.expirationDate,
        userId: user.id,
      };

      if (isEditing) {
        await cardInfoAPI.updateCardInfo(editingCardId, cardInfoRequestDto);
      } else {
        await cardInfoAPI.addCardInfo(user.id, cardInfoRequestDto);
      }

      setNewCard({ number: '', holder: '', expirationDate: '' });
      setIsModalOpen(false);
      setIsEditing(false);
      setEditingCardId(null);
      fetchCards();
    } catch (error) {
      console.error('Ошибка сохранения карты:', error);
    }
  };
  const handleEditCard = (card) => {
    setIsEditing(true);
    setEditingCardId(card.id);
    setNewCard({
      number: card.number,
      holder: card.holder,
      expirationDate: card.expirationDate.split('T')[0],
    });
    setIsModalOpen(true);
  };
  const handleDeleteCard = async (cardId) => {
    try {
      await cardInfoAPI.deleteCardInfo(cardId);
      await fetchCards();
      setCards(cards.filter((card) => card.id !== cardId));
    } catch (error) {
      console.error('Ошибка удаления карты:', error);
    }
  };
  const maskCardNumber = (number) => '**** **** **** ' + number.slice(-4);
  const handleCardNumberChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 16) {
      setNewCard({ ...newCard, number: value });
    }
  };
  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Удалить этот заказ?')) return;

    try {
      await orderAPI.delete(orderId);
      setOrders((prevOrders) => prevOrders.filter(o => o.order.id !== orderId));
    } catch (error) {
      console.error('Ошибка удаления заказа:', error);
      alert('Не удалось удалить заказ. Попробуйте позже.');
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }
  const getStatusBadge = (status) => {
    switch (status) {
      case 'PAID': return <span className="status-badge paid">Оплачен</span>;
      case 'PROCESSING': return <span className="status-badge processing">В обработке</span>;
      case 'FAILED': return <span className="status-badge failed">Ошибка</span>;
      default: return <span className="status-badge default">{status || 'В ОБРАБОТКЕ'}</span>;
    }
  };

  return (
    <>
      <div className="home-container">
        <div className="home-page-header">
          <div className="profile-icon">
            <UserIcon />
          </div>
          <div>
            <h1>Личный кабинет</h1>
            <p className="text-muted">
              Управление профилем и платежными методами
            </p>
          </div>
        </div>

        <div className="tabs-container">
          <div className="tabs-list">
            <div
              className={`tab-trigger ${activeTab === 'profile' ? 'active' : ''
                }`}
              onClick={() => setActiveTab('profile')}
            >
              Профиль
            </div>
            <div
              className={`tab-trigger ${activeTab === 'orders' ? 'active' : ''
                }`}
              onClick={() => setActiveTab('orders')}
            >
              Заказы
            </div>
            <div
              className={`tab-trigger ${activeTab === 'cards' ? 'active' : ''
                }`}
              onClick={() => setActiveTab('cards')}
            >
              Карты
            </div>
          </div>

          <div className="tab-content">
            {activeTab === 'profile' && (
              <div className="profile-card">
                <div className="profile-card-header">
                  <h3>Персональная информация</h3>
                  <p className="text-muted">Данные вашего аккаунта</p>
                </div>
                <div className="profile-card-content">
                  <div className="info-grid">
                    <div className="info-field">
                      <label>Имя</label>
                      <p>{user.name}</p>
                    </div>
                    <div className="info-field">
                      <label>Фамилия</label>
                      <p>{user.surname}</p>
                    </div>
                  </div>
                  <div className="separator"></div>
                  <div className="info-field">
                    <label>Email</label>
                    <p>{user.email}</p>
                  </div>
                  <div className="separator"></div>
                  <div className="info-field">
                    <label>Дата рождения</label>
                    <p>
                      {new Date(user.birthDate).toLocaleDateString('ru-RU')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="profile-card">
                <div className="profile-card-header">
                  <h3>Мои заказы</h3>
                  <p className="text-muted">История ваших заказов</p>
                </div>
                <div className="profile-card-content">
                  {ordersLoading ? (
                    <div className="centered-placeholder">
                      <p>Загрузка заказов...</p>
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="centered-placeholder">
                      <p>У вас пока нет заказов</p>
                    </div>
                  ) : (
                    <div className="orders-list">
                      {orders.map((orderWrapper) => {
                        const order = orderWrapper.order;
                        if (!order) return null;

                        const totalAmount = payments.get(order.id);

                        return (
                          <div className="order-card" key={order.id}>
                            <div className="order-header">
                              <div>
                                <h4>Заказ #{order.id}</h4>
                                <p className="text-muted">
                                  {new Date(order.creationDate).toLocaleString('ru-RU')}
                                </p>
                              </div>
                              <div className="order-header-actions">
                                {getStatusBadge(order.status)}
                                <button
                                  className="btn-icon btn-delete"
                                  onClick={() => handleDeleteOrder(order.id)}
                                  title="Удалить заказ"
                                >
                                  <TrashIcon />
                                </button>
                              </div>
                            </div>
                            <div className="separator"></div>
                            <div className="order-items">
                              {order.items?.map((item) => (
                                <div className="order-item" key={item.item?.id || Math.random()}>
                                  <div className="order-item-image">
                                  </div>
                                  <div>
                                    <p>{item.item?.name || 'Название товара'}</p>
                                    <span className="text-muted">
                                      {item.quantity} шт. × {item.item?.price?.toLocaleString('ru-RU') || '0'} ₽
                                    </span>
                                  </div>
                                  <span className="order-item-total">
                                    {((item.item?.price || 0) * (item.quantity || 0)).toLocaleString('ru-RU')} ₽
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="separator"></div>
                            <div className="order-footer">
                              <span className="order-total">
                                {totalAmount !== undefined
                                  ? `Итого: ${totalAmount.toLocaleString('ru-RU')} ₽`
                                  : 'Итого: ...'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'cards' && (
              <div className="profile-card">
                <div className="profile-card-header with-button">
                  <div>
                    <h3>Банковские карты</h3>
                    <p className="text-muted">Управление платежными картами</p>
                  </div>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setIsEditing(false);
                      setEditingCardId(null);
                      setNewCard({ number: '', holder: '', expirationDate: '' });
                      setIsModalOpen(true);
                    }}
                  >
                    + Добавить карту
                  </button>
                </div>
                <div className="profile-card-content">
                  {cardLoading ? (
                    <div className="centered-placeholder">
                      <p>Загрузка карт...</p>
                    </div>
                  ) : cards.length === 0 ? (
                    <div className="centered-placeholder">
                      <p>У вас пока нет добавленных карт</p>
                    </div>
                  ) : (
                    <div className="card-list">
                      {cards.map((card) => (
                        <div className="card-item" key={card.id}>
                          <div className="card-item-icon">
                            <CardIcon />
                          </div>
                          <div className="card-item-details">
                            <p>{maskCardNumber(card.number)}</p>
                            <label>{card.holder}</label>
                          </div>
                          <button
                            className="btn-icon"
                            onClick={() => handleEditCard(card)}
                            title="Редактировать карту"
                          >
                            <EditIcon />
                          </button>
                          <button
                            className="btn-icon"
                            onClick={() => handleDeleteCard(card.id)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          className="btn btn-outline"
          onClick={() => navigate('/catalog')}
        >
          Вернуться в каталог
        </button>
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{isEditing ? 'Редактировать карту' : 'Добавить карту'}</h3>
              <p className="text-muted">Введите данные вашей карты</p>
            </div>
            <form className="modal-body" onSubmit={handleAddCard}>
              <div className="info-field">
                <label htmlFor="cardNumber">Номер карты</label>
                <input
                  type="text"
                  id="cardNumber"
                  placeholder="1234567812345678"
                  required
                  maxLength={16}
                  value={newCard.number}
                  onChange={handleCardNumberChange}
                />
              </div>
              <div className="info-field">
                <label htmlFor="cardHolder">Держатель карты</label>
                <input
                  type="text"
                  id="cardHolder"
                  placeholder="IVAN PETROV"
                  required
                  value={newCard.holder}
                  onChange={(e) =>
                    setNewCard({
                      ...newCard,
                      holder: e.target.value.toUpperCase(),
                    })
                  }
                />
              </div>
              <div className="info-field">
                <label htmlFor="cardExpiry">Дата окончания (ДД/MM/ГГГГ)</label>
                <input
                  type="date"
                  id="cardExpiry"
                  required
                  min={today}
                  value={newCard.expirationDate}
                  onChange={(e) =>
                    setNewCard({
                      ...newCard,
                      expirationDate: e.target.value,
                    })
                  }
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsModalOpen(false)}
                >
                  Отмена
                </button>
                <button type="submit" className="btn btn-primary">
                  {isEditing ? 'Сохранить изменения' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Home;
