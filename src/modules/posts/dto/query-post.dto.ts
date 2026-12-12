
import {
  IsOptional,
  IsUUID,
  IsEnum,
} from 'class-validator';
import { PostStatus, SocialPlatform } from 'src/common/enums/post.enum';


export class QueryPostDto {
  @IsOptional()
  @IsUUID()
  businessId?: string;

  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @IsOptional()
  @IsEnum(SocialPlatform)
  platform?: SocialPlatform;
}
