import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure, clearError } from '../store/slices/authSlice';
import { authAPI, userAPI } from '../services/api';
import '../styles/Login.css';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearError());
    if (isAuthenticated) navigate('/');
  }, [isAuthenticated, navigate, dispatch]);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(loginStart());

    try {
      const loginResponse = await authAPI.signIn(formData);
      const { accessToken, refreshToken } = loginResponse.data;

      if (!accessToken || !refreshToken) {
        throw new Error('No tokens received from server');
      }

      localStorage.setItem('token', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      const userResponse = await userAPI.getByEmail(formData.email);
      localStorage.setItem('user', JSON.stringify(userResponse.data));

      dispatch(
        loginSuccess({
          user: userResponse.data,
          refreshToken: refreshToken,
        })
      );

      navigate('/');
    } catch (err) {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');

      let msg = 'Ошибка входа. Попробуйте снова.';

      if (err.response?.status === 401) {
        msg = 'Неправильный логин или пароль.';
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      } else if (err.response?.data?.error) {
        msg = err.response.data.error;
      } else if (err.message) {
        msg = err.message;
      }

      dispatch(loginFailure(msg));
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">➡️</div>
          <h2>Вход в аккаунт</h2>
          <p>Введите свои данные для входа</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              className="form-input"
              placeholder="ivan@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Пароль</label>
            <input
              type="password"
              name="password"
              className="form-input"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          {error && <div className="error-box">{error}</div>}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Вход...' : 'Войти'}
          </button>

          <p className="login-footer">
            Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
