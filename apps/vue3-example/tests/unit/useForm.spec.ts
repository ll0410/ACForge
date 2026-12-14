import { describe, expect, it, vi } from 'vitest'
import { useForm } from '@acforge/ui'
import { withSetup } from './helpers/withSetup'

interface Values extends Record<string, unknown> {
  email: string
  quantity: string
}

describe('useForm', () => {
  it('必填校验与自定义校验共用同一份规则', () => {
    const { result } = withSetup(() =>
      useForm<Values>({
        initial: { email: '', quantity: '1' },
        rules: {
          email: { required: true },
          quantity: {
            validate: (value) => (Number(value) > 0 ? undefined : '数量必须大于 0'),
          },
        },
      }),
    )

    expect(result.validateAll()).toBe(false)
    expect(result.errors.email).toBe('此项为必填')

    result.values.email = 'ada@acforge.dev'
    expect(result.validateAll()).toBe(true)
    expect(result.errors.email).toBeUndefined()
  })

  it('校验不通过时不调用 onSubmit', async () => {
    const onSubmit = vi.fn()
    const { result } = withSetup(() =>
      useForm<Values>({
        initial: { email: '', quantity: '1' },
        rules: { email: { required: true } },
        onSubmit,
      }),
    )

    await expect(result.handleSubmit()).resolves.toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('提交成功后 submitting 归位', async () => {
    const onSubmit = vi.fn(async () => {
      await Promise.resolve()
    })
    const { result } = withSetup(() =>
      useForm<Values>({
        initial: { email: 'ada@acforge.dev', quantity: '2' },
        onSubmit,
      }),
    )

    await expect(result.handleSubmit()).resolves.toBe(true)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(result.submitting.value).toBe(false)
  })

  it('reset 同时还原值与错误', () => {
    const { result } = withSetup(() =>
      useForm<Values>({
        initial: { email: '', quantity: '1' },
        rules: { email: { required: true } },
      }),
    )

    result.validateAll()
    result.values.quantity = '9'
    result.reset()

    expect(result.values.email).toBe('')
    expect(result.values.quantity).toBe('1')
    expect(result.errors.email).toBeUndefined()
  })
})
