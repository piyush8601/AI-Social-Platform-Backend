export interface GeneratedContent {
    caption: string;
    hashtags: string[];
    cta: string;
}

export interface ClaimValidationResult {
    isValid: boolean;
    unsupportedClaims: string[];
    warnings: string[];
    explanation: string;
}

export interface GeneratedContentResult {
    content: GeneratedContent;
    validation: ClaimValidationResult;
}