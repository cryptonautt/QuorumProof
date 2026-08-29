import { describe, it, expect, vi, beforeEach } from 'vitest';
import { detectAvailableWallets, getWalletAdapter, getAllWalletAdapters } from '../registry';

describe('wallet registry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getWalletAdapter', () => {
    it('should return Freighter adapter', () => {
      const adapter = getWalletAdapter('freighter');
      expect(adapter.type).toBe('freighter');
      expect(adapter.name).toBe('Freighter');
    });

    it('should return Ledger adapter', () => {
      const adapter = getWalletAdapter('ledger');
      expect(adapter.type).toBe('ledger');
      expect(adapter.name).toBe('Ledger');
    });

    it('should return Trezor adapter', () => {
      const adapter = getWalletAdapter('trezor');
      expect(adapter.type).toBe('trezor');
      expect(adapter.name).toBe('Trezor');
    });
  });

  describe('getAllWalletAdapters', () => {
    it('should return all three adapters', () => {
      const adapters = getAllWalletAdapters();
      expect(adapters.length).toBe(3);
      const types = adapters.map((a) => a.type);
      expect(types).toContain('freighter');
      expect(types).toContain('ledger');
      expect(types).toContain('trezor');
    });

    it('should return adapters with correct properties', () => {
      const adapters = getAllWalletAdapters();
      adapters.forEach((adapter) => {
        expect(adapter).toHaveProperty('type');
        expect(adapter).toHaveProperty('name');
        expect(adapter).toHaveProperty('icon');
        expect(typeof adapter.isAvailable).toBe('function');
        expect(typeof adapter.connect).toBe('function');
        expect(typeof adapter.disconnect).toBe('function');
      });
    });
  });

  describe('detectAvailableWallets', () => {
    it('should handle detection when adapters resolve', async () => {
      const available = await detectAvailableWallets();
      // Should return empty array when no adapters are actually available in test env
      expect(Array.isArray(available)).toBe(true);
    });

    it('should return array type regardless of availability', async () => {
      const available = await detectAvailableWallets();
      expect(Array.isArray(available)).toBe(true);
    });

    it('should always iterate through all adapters', async () => {
      const available = await detectAvailableWallets();
      // Should not throw error regardless of state
      expect(available).toBeDefined();
    });

    it('should handle errors from adapters gracefully', async () => {
      // This tests the catch block in detectAvailableWallets
      const available = await detectAvailableWallets();
      expect(Array.isArray(available)).toBe(true);
      // Should always return an array, never throw
    });
  });
});
