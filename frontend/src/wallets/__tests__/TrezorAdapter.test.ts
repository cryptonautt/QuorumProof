import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TrezorAdapter } from '../TrezorAdapter';

// Mock @trezor/connect
vi.mock('@trezor/connect', () => {
  return {
    default: {
      init: vi.fn(),
      stellarGetPublicKey: vi.fn(),
      stellarSignTransaction: vi.fn(),
    },
  };
});

describe('TrezorAdapter', () => {
  let adapter: TrezorAdapter;

  beforeEach(() => {
    adapter = new TrezorAdapter();
    vi.clearAllMocks();
  });

  describe('isAvailable', () => {
    it('should return true when Trezor Connect initializes successfully', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.init).mockResolvedValue(true);

      const result = await adapter.isAvailable();

      expect(result).toBe(true);
      expect(TrezorConnect.init).toHaveBeenCalledWith({
        manifest: {
          email: 'support@quorumproof.com',
          appUrl: 'https://quorumproof.com',
        },
      });
    });

    it('should return false when Trezor Connect initialization fails', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.init).mockResolvedValue(false);

      const result = await adapter.isAvailable();

      expect(result).toBe(false);
    });

    it('should return false when Trezor throws an error', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.init).mockRejectedValue(new Error('Bridge not running'));

      const result = await adapter.isAvailable();

      expect(result).toBe(false);
    });
  });

  describe('connect', () => {
    it('should successfully connect and return address', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');
      const expectedAddress = 'GBUQWP3BOUZX34ULNQG23RQ6F5LGXV5QTSB7XZMHTOOBNXVU74Z5TCIX';

      vi.mocked(TrezorConnect.stellarGetPublicKey).mockResolvedValue({
        success: true,
        payload: { publicKey: expectedAddress },
      } as any);

      const address = await adapter.connect();

      expect(address).toBe(expectedAddress);
      expect(TrezorConnect.stellarGetPublicKey).toHaveBeenCalledWith({
        path: "m/44'/148'/0'",
      });
      expect(adapter.isConnected()).toBe(true);
      expect(adapter.getAddress()).toBe(expectedAddress);
    });

    it('should throw error when getting public key fails', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.stellarGetPublicKey).mockResolvedValue({
        success: false,
        payload: { error: 'Device not connected' },
      } as any);

      await expect(adapter.connect()).rejects.toThrow('Device not connected');
    });

    it('should throw error when payload has no public key', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.stellarGetPublicKey).mockResolvedValue({
        success: true,
        payload: { publicKey: undefined },
      } as any);

      await expect(adapter.connect()).rejects.toThrow();
    });

    it('should provide usable error message for failed response', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.stellarGetPublicKey).mockResolvedValue({
        success: false,
        payload: { error: 'User rejected' },
      } as any);

      await expect(adapter.connect()).rejects.toThrow('User rejected');
    });

    it('should handle missing error message gracefully', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.stellarGetPublicKey).mockResolvedValue({
        success: false,
        payload: {},
      } as any);

      await expect(adapter.connect()).rejects.toThrow('Failed to get address from Trezor');
    });
  });

  describe('disconnect', () => {
    it('should clear address on disconnect', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');

      vi.mocked(TrezorConnect.stellarGetPublicKey).mockResolvedValue({
        success: true,
        payload: { publicKey: 'GTEST' },
      } as any);

      await adapter.connect();
      expect(adapter.isConnected()).toBe(true);

      adapter.disconnect();

      expect(adapter.isConnected()).toBe(false);
      expect(adapter.getAddress()).toBe(null);
    });
  });

  describe('signTransaction', () => {
    it('should sign transaction and return signature', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');
      const txnXdr = 'AAAAAgAAAADl+/qtKJGDTuzyla80hHiMvxKQDb3NsRnP5EXoq8I4BAAACgAKEWkAAAAAAAAAAAAAAAABAAAAAAAAAAA=';
      const expectedSignature = 'mockSignatureData';

      vi.mocked(TrezorConnect.stellarSignTransaction).mockResolvedValue({
        success: true,
        payload: { signature: expectedSignature },
      } as any);

      const signature = await adapter.signTransaction(txnXdr);

      expect(signature).toBe(expectedSignature);
      expect(TrezorConnect.stellarSignTransaction).toHaveBeenCalledWith({
        path: "m/44'/148'/0'",
        transaction: txnXdr,
      });
    });

    it('should throw error when signing fails', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');
      const txnXdr = 'AAAAAgAAAADl+/qtKJGDTuzyla80hHiMvxKQDb3NsRnP5EXoq8I4BAAACgAKEWkAAAAAAAAAAAAAAAABAAAAAAAAAAA=';

      vi.mocked(TrezorConnect.stellarSignTransaction).mockResolvedValue({
        success: false,
        payload: { error: 'User rejected on device' },
      } as any);

      await expect(adapter.signTransaction(txnXdr)).rejects.toThrow('User rejected on device');
    });

    it('should provide usable error message for failed signature', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');
      const txnXdr = 'AAAAAgAAAADl+/qtKJGDTuzyla80hHiMvxKQDb3NsRnP5EXoq8I4BAAACgAKEWkAAAAAAAAAAAAAAAABAAAAAAAAAAA=';

      vi.mocked(TrezorConnect.stellarSignTransaction).mockResolvedValue({
        success: false,
        payload: { error: 'Device not connected' },
      } as any);

      await expect(adapter.signTransaction(txnXdr)).rejects.toThrow('Device not connected');
    });

    it('should handle missing error message in signature response', async () => {
      const { default: TrezorConnect } = await import('@trezor/connect');
      const txnXdr = 'AAAAAgAAAADl+/qtKJGDTuzyla80hHiMvxKQDb3NsRnP5EXoq8I4BAAACgAKEWkAAAAAAAAAAAAAAAABAAAAAAAAAAA=';

      vi.mocked(TrezorConnect.stellarSignTransaction).mockResolvedValue({
        success: false,
        payload: {},
      } as any);

      await expect(adapter.signTransaction(txnXdr)).rejects.toThrow('Failed to sign with Trezor');
    });
  });

  describe('adapter properties', () => {
    it('should have correct type and name', () => {
      expect(adapter.type).toBe('trezor');
      expect(adapter.name).toBe('Trezor');
      expect(adapter.icon).toBe('🔒');
    });

    it('should not be connected initially', () => {
      expect(adapter.isConnected()).toBe(false);
      expect(adapter.getAddress()).toBe(null);
    });
  });
});
