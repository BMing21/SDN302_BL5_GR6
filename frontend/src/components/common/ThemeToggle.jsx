// Nút đổi giao diện sáng / tối (lưu vào localStorage, mặc định theo hệ điều hành)
import { useState } from 'react';
import { IconSun, IconMoon } from '@tabler/icons-react';

const KEY = 'fu-theme';

const getTheme = () => document.documentElement.getAttribute('data-bs-theme') || 'light';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getTheme);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-bs-theme', next);
    localStorage.setItem(KEY, next);
    setTheme(next);
  };

  return (
    <button
      type="button"
      className="btn btn-ghost btn-icon theme-toggle"
      onClick={toggle}
      title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      aria-label="Đổi giao diện sáng / tối"
    >
      {theme === 'dark' ? <IconSun size={19} /> : <IconMoon size={19} />}
    </button>
  );
}
