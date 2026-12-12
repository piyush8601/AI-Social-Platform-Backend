
import { Injectable } from '@nestjs/common';
import { SocialPlatform } from 'src/common/enums/post.enum';

@Injectable()
export class MockPublishingProvider {
    async publish(
        platform: SocialPlatform,
        content: {
            caption: string;
            hashtags: string[];
            cta: string | null;
        },
    ) {
        // Simulates an external API call.
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // Uncomment to test automatic retries.
        // if (Math.random() < 0.3) {
        //   throw new Error('Mock provider temporary failure');
        // }

        return {
            success: true,
            mock: true,
            platform,
            externalPostId: `mock_${platform}_${Date.now()}`,
            message: `Successfully published to ${platform}`,
            publishedContent: content,
        };
    }
}
