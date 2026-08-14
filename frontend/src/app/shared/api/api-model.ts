/* tslint:disable */
/* eslint-disable */

export interface CreateExpenserItemDto {
    name: string;
    value: number;
}

export interface ExpenserItem {
    done: boolean;
    id: number;
    name: string;
    value: number;
}

export interface UpsertExpenserBudgetDto {
    value: number;
}
