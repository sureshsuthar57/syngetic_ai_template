import { UndoRedoProvider, ProviderType } from './types';
import { LocalStorageProvider } from './LocalStorageProvider';
import { APIProvider } from './APIProvider';

export class ProviderFactory {
    /**
     * Creates the appropriate undo/redo provider based on the specified type
     * @param type - The type of provider to create ('localStorage' or 'api')
     * @param workflowAPI - Optional workflow API instance (required for 'api' type)
     * @returns The configured provider instance
     * @throws Error if provider type is unknown or if workflowAPI is missing for 'api' type
     */
    static createProvider(type: ProviderType, workflowAPI?: any): UndoRedoProvider {
        switch (type) {
            case 'localStorage':
                return new LocalStorageProvider();

            case 'api':
                if (!workflowAPI) {
                    throw new Error('WorkflowAPI is required for API provider');
                }
                return new APIProvider(workflowAPI);

            default:
                throw new Error(`Unknown provider type: ${type}. Supported types are 'localStorage' and 'api'`);
        }
    }

    /**
     * Creates a provider with fallback logic
     * If the primary provider fails, it will fall back to localStorage
     * @param primaryType - The primary provider type to try
     * @param workflowAPI - Optional workflow API instance
     * @returns The configured provider instance
     */
    static createProviderWithFallback(primaryType: ProviderType, workflowAPI?: any): UndoRedoProvider {
        try {
            return this.createProvider(primaryType, workflowAPI);
        } catch (error) {
            console.warn(`Failed to create ${primaryType} provider, falling back to localStorage:`, error);
            return new LocalStorageProvider();
        }
    }

    /**
     * Validates if a provider type is supported
     * @param type - The provider type to validate
     * @returns True if the type is supported, false otherwise
     */
    static isSupportedProviderType(type: string): type is ProviderType {
        return type === 'localStorage' || type === 'api';
    }

    /**
     * Gets the default provider type
     * @returns The default provider type
     */
    static getDefaultProviderType(): ProviderType {
        return 'localStorage';
    }

    /**
     * Creates a provider based on environment or configuration
     * This method can be extended to read from environment variables or config files
     * @param workflowAPI - Optional workflow API instance
     * @returns The configured provider instance
     */
    static createProviderFromConfig(workflowAPI?: any): UndoRedoProvider {
        // In a real implementation, you might read this from environment variables
        // or a configuration file
        const providerType = this.getDefaultProviderType();

        try {
            return this.createProvider(providerType, workflowAPI);
        } catch (error) {
            console.warn(`Failed to create provider from config, using fallback:`, error);
            return this.createProviderWithFallback('localStorage', workflowAPI);
        }
    }
}
