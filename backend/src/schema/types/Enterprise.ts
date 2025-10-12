import { ObjectType, Field, ID } from 'type-graphql';

@ObjectType()
export class Enterprise {
  @Field(()=>ID) id!: string;
  @Field() name!: string;
  @Field() status!: string;
  @Field() createdAt!: string;
  @Field() updatedAt!: string;
}
