import { expect, test } from '@playwright/test';

const EMAIL = process.env.RIDGE_E2E_EMAIL ?? 'athlete@example.test';
const PASSWORD = process.env.RIDGE_E2E_PASSWORD ?? '';
const OTHER_EMAIL = process.env.RIDGE_E2E_OTHER_EMAIL ?? 'other@example.test';
const OTHER_PASSWORD = process.env.RIDGE_E2E_OTHER_PASSWORD ?? '';

test.describe('RIDGE Production E2E', () => {
  test('full strength workout lifecycle, reload persistence, mobile 390px, and account isolation', async ({
    page,
    browser,
  }) => {
    test.skip(!PASSWORD, 'RIDGE_E2E_PASSWORD not configured');

    // 1. Login
    await page.goto('/');
    await page.getByLabel('Электронная почта').fill(EMAIL);
    await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByRole('link', { name: 'Обзор' }).first()).toBeVisible();

    // 2. Create strength workout
    await page.goto('/workouts/new');
    const titleInput = page.getByLabel('Название тренировки');
    await titleInput.fill('E2E Сила и кор');

    // 3. Add step-ups and record sets with 75 cm and 50 cm platform heights
    await page.getByRole('button', { name: 'Добавить упражнение' }).click();
    await page.getByPlaceholder('Поиск по названию или инвентарю...').fill('Зашагивания');
    await page.getByText('Зашагивания на платформу').first().click();

    await page.getByRole('textbox', { name: 'Высота (см)', exact: true }).fill('75');
    await page.getByRole('textbox', { name: 'Повторы', exact: true }).fill('10');
    await page.getByRole('button', { name: 'Отметить подход выполненным' }).first().click();
    await page.getByRole('button', { name: 'Дублировать подход' }).first().click();
    await page.getByRole('textbox', { name: 'Высота (см)', exact: true }).nth(1).fill('50');
    await page.getByRole('button', { name: 'Отметить подход выполненным' }).nth(1).click();

    // 4. Add horizontal back extensions with +10 kg
    await page.getByRole('button', { name: 'Добавить упражнение' }).click();
    await page.getByPlaceholder('Поиск по названию или инвентарю...').fill('гиперэкстензия');
    await page.getByText('Горизонтальная гиперэкстензия').first().click();
    await page.getByRole('textbox', { name: 'Доп. вес (кг)', exact: true }).fill('10');
    await page.getByRole('textbox', { name: 'Повторы', exact: true }).last().fill('12');
    await page.getByRole('button', { name: 'Отметить подход выполненным' }).last().click();

    // 5. Add side plank with duration 25s
    await page.getByRole('button', { name: 'Добавить упражнение' }).click();
    await page.getByPlaceholder('Поиск по названию или инвентарю...').fill('Боковая планка');
    await page.getByText('Боковая планка').first().click();
    await page.getByRole('textbox', { name: 'Время (сек)', exact: true }).fill('25');
    await page.getByRole('button', { name: 'Отметить подход выполненным' }).last().click();

    // 6. Complete workout
    await page.getByRole('button', { name: 'Завершить' }).click();
    await expect(page).toHaveURL(/\/workouts\/[0-9a-f-]+$/);
    const createdUrl = page.url();

    // 7. Verify persisted measurements & reload
    await expect(page.getByText('75 см')).toBeVisible();
    await expect(page.getByText('50 см')).toBeVisible();
    await expect(page.getByText('+10 кг')).toBeVisible();
    await expect(page.getByText('25 с')).toBeVisible();

    await page.reload();
    await expect(page.getByText('E2E Сила и кор')).toBeVisible();

    // 8. Check History & Analytics
    await page.goto('/history');
    await expect(page.getByText('E2E Сила и кор')).toBeVisible();

    await page.goto('/analytics');
    await expect(page.getByRole('heading', { name: 'Аналитика и прогресс' })).toBeVisible();

    // 9. Mobile 390px layout check (no horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);

    // 10. Unauthorized access / isolation check with second account
    if (OTHER_PASSWORD) {
      const otherCtx = await browser.newContext();
      const otherPage = await otherCtx.newPage();
      await otherPage.goto('/');
      await otherPage.getByLabel('Электронная почта').fill(OTHER_EMAIL);
      await otherPage.getByLabel('Пароль', { exact: true }).fill(OTHER_PASSWORD);
      await otherPage.getByRole('button', { name: 'Войти' }).click();
      await expect(otherPage.getByRole('link', { name: 'Обзор' }).first()).toBeVisible();

      await otherPage.goto(createdUrl);
      await expect(otherPage.getByText('Тренировка не найдена.')).toBeVisible();
      await otherCtx.close();
    }
  });

  test('climbing attempt logging and recovery check-in', async ({ page }) => {
    test.skip(!PASSWORD, 'RIDGE_E2E_PASSWORD not configured');

    await page.goto('/');
    await page.getByLabel('Электронная почта').fill(EMAIL);
    await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByRole('link', { name: 'Обзор' }).first()).toBeVisible();

    // Climbing flow (2 distinct routes)
    await page.goto('/climbing/new');
    await page.getByLabel('Место').fill('Скалодром Север');
    await page.getByPlaceholder('Название или номер трассы').fill('Кварцевый карниз');
    await page.getByRole('button', { name: 'Трасса пройдена' }).click();
    await page.getByPlaceholder('Название или номер трассы').fill('Гранитный угол');
    await page.getByRole('button', { name: 'Срыв / попытка' }).click();
    await page.getByRole('button', { name: 'Завершить' }).click();
    await expect(page).toHaveURL(/\/workouts\/[0-9a-f-]+$/);
    await expect(page.getByText('Кварцевый карниз')).toBeVisible();
    await expect(page.getByText('Гранитный угол')).toBeVisible();

    // Recovery check-in flow
    await page.goto('/recovery');
    await page.getByRole('button', { name: 'Сохранить чек-ин' }).click();
    await expect(page.getByText('Чек-ин сохранён.')).toBeVisible();

    // Delete workout flow (quoted If-Match revision)
    await page.goto('/history');
    await page.getByText('Сессия скалолазания').first().click();
    await expect(page).toHaveURL(/\/workouts\/[0-9a-f-]+$/);
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Удалить тренировку' }).click();
    await expect(page).toHaveURL(/\/history$/);
  });
});
