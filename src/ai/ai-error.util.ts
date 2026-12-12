import {
    BadGatewayException,
    GatewayTimeoutException,
} from '@nestjs/common';

export function toAiException(error: unknown, signal?: AbortSignal): Error {
    const cause = error as { name?: string; code?: string; message?: string };
    const timedOut = signal?.aborted ||
        cause?.name?.toLowerCase().includes('timeout') ||
        cause?.code === 'ETIMEDOUT' ||
        cause?.code === 'UND_ERR_CONNECT_TIMEOUT';

    if (timedOut) {
        return new GatewayTimeoutException({
            success: false,
            message: 'AI request timed out. Please try again.',
        });
    }

    return aiBadGatewayException(
        'AI service could not complete the request. Please try again.',
    );
}

export function aiBadGatewayException(message: string): BadGatewayException {
    return new BadGatewayException({ success: false, message });
}
