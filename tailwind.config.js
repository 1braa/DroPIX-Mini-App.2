/** Дизайн-токены DroPix. После готовых макетов Figma значения заменить здесь, не в компонентах. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#100E26',     // фон приложения
        surface: '#1E1B3A',   // карточки
        raised: '#27234A',    // поднятые элементы
        line: '#35305F',      // границы
        ink: '#F2F0FF',       // основной текст
        mute: '#9C97C7',      // вторичный текст
        star: '#FFC44D',      // Stars, баланс, цены
        drop: '#3EE6D0',      // фирменный бирюзовый (капля в логотипе)
        action: '#7C5CFF',    // главные кнопки
        ok: '#4ADE9A',
        bad: '#FF6B7A',
        rarity: {
          common: '#8F8BB5',
          rare: '#4FA3FF',
          epic: '#B66BFF',
          legendary: '#F5B544',
        },
      },
      fontFamily: { sans: ['"Onest Variable"', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '20px', chip: '12px' },
      spacing: {
        'safe-top': 'var(--safe-top)',
        'safe-bottom': 'var(--safe-bottom)',
      },
    },
  },
  plugins: [],
};
