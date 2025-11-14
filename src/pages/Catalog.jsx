import React, { useState, useEffect } from 'react';
import { itemsAPI } from '../services/api';
import '../styles/Catalog.css';
import { useDispatch } from 'react-redux';
import { addItem } from '../store/slices/cartSlice';

const Catalog = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        const response = await itemsAPI.getAll();
        setItems(response.data);
      } catch (err) {
        setError('Не удалось загрузить товары.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  const handleAddToCart = (item) => {
    dispatch(addItem(item));
  };

  return (
    <div className="catalog-container">
      <h1 className="catalog-title">Каталог товаров</h1>

      {loading && <div className="catalog-loading">Загрузка...</div>}
      {error && <div className="catalog-error">{error}</div>}

      {!loading && !error && items.length === 0 && (
        <div className="catalog-empty">Товаров пока нет.</div>
      )}

      <div className="catalog-grid">
        {items.map((item) => (
          <div className="catalog-card" key={item.id}>
            <div className="card-image-placeholder">
            </div>
            <div className="card-content">
              <h3 className="card-title">{item.name}</h3>
              <p className="card-price">{item.price?.toLocaleString('ru-RU') || '0'} ₽</p>
              <button
                className="card-button"
                onClick={() => handleAddToCart(item)}
              >
                Добавить в корзину
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Catalog;
