import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsUUID, ValidateNested, IsNumber, Matches } from 'class-validator';
import { Type } from 'class-transformer';
import { DATE_ANSWER_REGEX } from '@/common/utils/date-only.util';

export class AnswerDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectedOptionIds?: string[]; // For MCQ/Multiple choice/Dropdown/Rating (single or multiple selection)

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  text?: string; // For subjective/essay

  @ApiPropertyOptional({ type: [Object] })
  @IsOptional()
  @IsArray()
  matches?: Array<{
    optionId: string;
    matchWith: string;
  }>; // For matching questions - optionId matches with matchWith text

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  blanks?: string[]; // For fill-in-the-blank

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  rating?: number; // For rating questions without options (legacy support)

  @ApiPropertyOptional({
  description: 'AWS S3 file URL for file-type questions (feedback/reflection). Use Assessment service POST /file/upload to upload and get this URL, then submit here.',
    example: 'https://bucket.s3.region.amazonaws.com/path/to/file.pdf',
  })
  @IsOptional()
  @IsString()
  file?: string; // For file upload questions (feedback/reflection forms)

  @ApiPropertyOptional({
    description:
      'Selected date for date-type questions, year-first to match the question format: YYYY-MM-DD (DD/MM/YYYY), YYYY-MM (MM/YYYY) or YYYY (YYYY).',
    example: '2026-11-27',
  })
  @IsOptional()
  @IsString()
  @Matches(DATE_ANSWER_REGEX, { message: 'answer.date must be YYYY-MM-DD, YYYY-MM or YYYY' })
  date?: string; // For date questions
}

export class SubmitAnswerDto {
  @ApiProperty()
  @IsUUID()
  questionId: string;

  @ApiProperty()
  @ValidateNested()
  @Type(() => AnswerDto)
  answer: AnswerDto;
}

export class SubmitMultipleAnswersDto {
  @ApiProperty({ type: [SubmitAnswerDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubmitAnswerDto)
  answers: SubmitAnswerDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  timeSpent?: number; // Total time spent on all questions in seconds
} 