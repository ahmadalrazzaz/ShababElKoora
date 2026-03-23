// src/utils/compressPhoto.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { compressPhoto } from './compressPhoto'

beforeEach(() => {
  // Provide minimal stubs so the Promise resolves in jsdom
  vi.stubGlobal('URL', {
    createObjectURL: () => 'blob:mock',
    revokeObjectURL: () => {},
  })
  const mockCtx = { drawImage: vi.fn() }
  const mockCanvas = { width: 0, height: 0, getContext: () => mockCtx, toDataURL: () => 'data:image/jpeg;base64,mock' }
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
    if (tag === 'canvas') return mockCanvas as unknown as HTMLCanvasElement
    return document.createElement(tag)
  })
})

describe('compressPhoto', () => {
  it('returns a data URL string starting with data:', async () => {
    // Manually trigger img.onload by overriding Image
    const OriginalImage = globalThis.Image
    class MockImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_: string) { setTimeout(() => this.onload?.(), 0) }
      width = 200
      height = 200
    }
    vi.stubGlobal('Image', MockImage)

    const blob = new Blob([new Uint8Array(4)], { type: 'image/jpeg' })
    const file = new File([blob], 'test.jpg', { type: 'image/jpeg' })
    const result = await compressPhoto(file)

    expect(typeof result).toBe('string')
    expect(result.startsWith('data:')).toBe(true)

    vi.stubGlobal('Image', OriginalImage)
  })

  it('rejects when the image fails to load', async () => {
    class MockImageError {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_: string) { setTimeout(() => this.onerror?.(), 0) }
      width = 0
      height = 0
    }
    vi.stubGlobal('Image', MockImageError)

    const blob = new Blob([new Uint8Array(4)], { type: 'image/jpeg' })
    const file = new File([blob], 'broken.jpg', { type: 'image/jpeg' })

    await expect(compressPhoto(file)).rejects.toThrow('Failed to load image')

    vi.stubGlobal('Image', globalThis.Image)
  })
})
