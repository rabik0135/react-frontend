import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { logout } from '../store/slices/authSlice'; 
import '../styles/Header.css';
import { selectCartTotalQuantity } from '../store/slices/cartSlice';
import {
  UserIcon,
  CartIcon,
} from './Icons';

const Header = () => {
  const { user } = useSelector((state) => state.auth);
  const totalQuantity = useSelector(selectCartTotalQuantity);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    dispatch(logout());
    navigate('/login');
  };

  return (
    <nav className="header-nav">
      <div className="header-container">
        <Link to="/catalog" className="header-logo">
          S
        </Link>
        <span className="logo-text">Shop</span>

        <div className="nav-links">
          <Link to="/catalog" className="nav-link-item active">
            Каталог
          </Link>
        </div>

        <div className="user-section">
          <Link to="/cart" className="btn-nav icon-btn cart-btn" title="Корзина">
            <CartIcon />
            {totalQuantity > 0 && (
              <span className="cart-badge">{totalQuantity}</span>
            )}
          </Link>

          <Link to="/" className="btn-nav user-btn">
            <UserIcon />
            <span>{user ? (user.name || 'Профиль') : 'Профиль'}</span>
          </Link>

          <button onClick={handleLogout} className="btn-nav btn-logout-nav">
            Выйти
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Header;
