export const themeTokens = {
  token: {
    colorPrimary: '#1A73E8',
    colorLink: '#1A73E8',

    // Разводим фоны: страница (серый), карточки/таблицы (белый)
    colorBgLayout: '#F5F7FA',        // фон страницы (чуть темнее)
    colorBgContainer: '#FFFFFF',     // фон карточек/таблиц (чистый белый)
    colorBorder: '#E6E8EB',          // границы на TN-матрицах видны
    colorBorderSecondary: '#EEF0F3',
    colorSplit: '#F0F1F5',

    borderRadius: 16,
    fontSize: 14,
    sizeUnit: 4, sizeStep: 2,
    padding: 16, paddingSM: 12, paddingXS: 8, margin: 16
  },
  components: {
    Layout: { headerHeight: 56, bodyBg: '#F5F7FA', siderBg: '#FFFFFF', headerPadding: '0' },
    Card:   { borderRadiusLG: 16, headerHeight: 48, padding: 0 }, // тело без паддинга — дадим wrapper-ом 16
    Table:  { headerBg: '#FAFAFC', rowHoverBg: '#F7FAFF', borderRadiusLG: 16 }
  }
};
