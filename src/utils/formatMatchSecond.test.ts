import { describe, expect, it } from 'vitest'
import { formatMatchSecond } from './formatMatchSecond'

describe('formatMatchSecond', () => {
  it("formats 0 seconds as 0'", () => expect(formatMatchSecond(0)).toBe("0'"))
  it("formats 65 seconds as 1'", () => expect(formatMatchSecond(65)).toBe("1'"))
  it("formats 600 seconds as 10'", () => expect(formatMatchSecond(600)).toBe("10'"))
  it("formats 3723 seconds as 62'", () => expect(formatMatchSecond(3723)).toBe("62'"))
})
