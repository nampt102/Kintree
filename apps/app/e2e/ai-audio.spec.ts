import type { Page } from '@playwright/test'
import { card, expect, expectNoHorizontalScroll, expectTouchTargets, openSampleTree, test } from './fixtures.ts'

// Ghi âm → đề xuất (change ai-audio-proposals). Tiêu đề "mock:" nên luôn dùng bộ giả lập, không gọi AI thật.

/** Tệp WAV im lặng 30 giây, 8 kHz một kênh. */
function wav(seconds = 30): Buffer {
  const data = seconds * 8000 * 2
  const b = Buffer.alloc(44 + data)
  b.write('RIFF', 0)
  b.writeUInt32LE(36 + data, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(8000, 24)
  b.writeUInt32LE(16000, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(data, 40)
  return b
}

async function openDialog(page: Page) {
  await page.getByRole('button', { name: 'Thêm', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Thêm ghi âm' }).click()
  return page.getByRole('dialog', { name: 'Thêm ghi âm' })
}

test.use({
  viewport: { width: 1280, height: 800 },
  // Micro giả của Chrome để thử ghi âm trong app.
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  permissions: ['microphone'],
})

test('phải xác nhận đồng ý; đề xuất từ ghi âm có đoạn nghe lại; nhận thì có nguồn', async ({ page, world }) => {
  await openSampleTree(page, world)
  const dialog = await openDialog(page)
  await dialog.locator('input[type=file]').setInputFiles({ name: 'ke.wav', mimeType: 'audio/wav', buffer: wav() })
  await dialog.getByLabel('Tên gọi (tuỳ chọn)').fill('mock:lời kể')
  const submit = dialog.getByRole('button', { name: 'Đưa vào và nghe' })
  await expect(submit).toBeDisabled()
  await dialog.getByRole('switch', { name: /đã đồng ý/ }).click()
  await submit.click()
  await expect(dialog).toBeHidden()

  const panel = page.getByRole('complementary', { name: 'Tư liệu' })
  await expect(panel.getByTestId('source-card')).toHaveAttribute('data-status', 'done', { timeout: 20_000 })
  await expect(panel.getByTestId('source-card')).toContainText('Ghi âm')
  await panel.getByRole('button', { name: 'Xem đề xuất từ mock:lời kể' }).click()
  const review = page.getByTestId('review')
  await expect(review.getByRole('button', { name: /^Nghe đoạn 0:/ })).toBeVisible()
  await expect(review.locator('audio')).toHaveCount(1)

  // Nhận đề xuất đầu: người mới vào cây, bảng người có dấu nguồn mở ra trình phát đúng đoạn.
  await page.getByTestId('proposal').getByRole('button', { name: 'Nhận', exact: true }).click()
  await expect(page.getByTestId('toast').filter({ hasText: 'Đã nhận đề xuất' })).toBeVisible()
  await page.getByRole('button', { name: 'Đóng hàng chờ duyệt' }).click()
  await page.getByRole('button', { name: 'Đóng ngăn tư liệu' }).click()
  await card(page, 'Nguyễn Văn Thử').click()
  await page.getByRole('button', { name: 'Nguồn của Họ tên' }).or(page.getByRole('button', { name: /^Nguồn của/ }).first()).first().click()
  await expect(page.getByTestId('source-item').first().getByRole('button', { name: /^Nghe đoạn/ })).toBeVisible()
})

test('ghi âm ngay trong app bằng micro', async ({ page, world }) => {
  await openSampleTree(page, world)
  const dialog = await openDialog(page)
  await dialog.getByRole('button', { name: 'Bắt đầu ghi âm' }).click()
  await page.waitForTimeout(1200)
  await dialog.getByRole('button', { name: 'Dừng ghi' }).click()
  await expect(dialog.locator('audio')).toBeVisible()
  await dialog.getByLabel('Tên gọi (tuỳ chọn)').fill('mock:ghi trong app')
  await dialog.getByRole('switch', { name: /đã đồng ý/ }).click()
  await dialog.getByRole('button', { name: 'Đưa vào và nghe' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('source-card')).toHaveAttribute('data-status', 'done', { timeout: 20_000 })
})

test('người xem không có mục thêm ghi âm', async ({ page, world }) => {
  await openSampleTree(page, world, world.viewer)
  await card(page, 'Nguyễn Văn An').waitFor()
  await page.getByRole('button', { name: 'Thêm', exact: true }).click()
  await expect(page.getByRole('menuitem', { name: 'Tải bản sao' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Thêm ghi âm' })).toHaveCount(0)
})

test('hộp ghi âm trên điện thoại: vùng chạm, không cuộn ngang', async ({ page, world }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openSampleTree(page, world)
  await openDialog(page)
  await expectNoHorizontalScroll(page)
  await expectTouchTargets(page)
})
