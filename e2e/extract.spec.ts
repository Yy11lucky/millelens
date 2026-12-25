import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test('Abstract import blocks inconsistent percentages and requires explicit assignment and review', async ({
  page,
}) => {
  await page.goto('/#compose/SELECT/primary/zh')
  await page.getByRole('button', { name: '从摘要提取人数' }).click()
  const text = page.locator('#excerpt')
  await text.fill('测试文本 11/200 (10.0%), 18/200 (9%).')
  await expect(page.locator('.blocked')).toContainText('5.500%')
  await expect(page.locator('.blocked button')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '核对分组' })).toBeDisabled()
  await page.getByText('试用虚构示例').click()
  const rows = page.locator('.candidate')
  await rows.nth(0).getByText('A 对照组').click()
  await rows.nth(0).getByText('B 干预组').click()
  await expect(page.getByRole('button', { name: '核对分组' })).toBeDisabled()
  await rows.nth(1).getByText('A 对照组').click()
  await page.getByRole('button', { name: '核对分组' }).click()
  await expect(page.locator('dialog')).not.toContainText('司美格鲁肽')
  const replace = page.getByRole('button', { name: '替换当前对照' })
  await expect(replace).toBeDisabled()
  for (const [key, value] of Object.entries({
    a: '常规组',
    b: '干预组',
    outcome: '再次就诊',
    period: '30 天',
  }))
    await page.locator('[name=extract-' + key + ']').fill(value)
  await expect(replace).toBeDisabled()
  await page.getByRole('checkbox').check()
  await expect(replace).toBeEnabled()
  await page.locator('[name=extract-b]').fill('常规组')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.locator('dialog [role=alert]')).toBeVisible()
  await page.locator('[name=extract-b]').fill('干预组')
  await page.getByRole('checkbox').check()
  await replace.click()
  await expect(page.locator('.result strong')).toContainText('少 35.00')
  await expect(page.locator('.result h2')).toHaveText('再次就诊')
  await expect(page.locator('[name=ae]')).toHaveValue('18')
  await expect(page.locator('[name=be]')).toHaveValue('11')
  await expect(page.locator('body')).not.toContainText('虚构教学示例')
  await page.getByRole('button', { name: '从摘要提取人数' }).click()
  await expect(text).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(page.locator('.result strong')).toContainText('少 35.00')
})
test('English mobile import dialog is keyboard accessible in both stages', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/#compose/SELECT/primary/en')
  const launch = page.getByRole('button', { name: 'Extract from text' })
  await launch.click()
  await page.getByText('Try fictional sample').click()
  await expect(page.locator('.candidate')).toHaveCount(2)
  for (const i of [0, 1]) {
    const modal = page.getByRole('dialog')
    await expect(modal).toBeVisible()
    await expect.poll(() => modal.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0)
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(
      report.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]),
    ).toEqual([])
    if (i === 0) {
      await page.getByRole('button', { name: 'B Intervention' }).first().click()
      await page.getByRole('button', { name: 'A Control' }).last().click()
      await page.getByRole('button', { name: 'Review groups' }).click()
    }
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(launch).toBeFocused()
})
