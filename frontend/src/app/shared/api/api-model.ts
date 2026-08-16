/* tslint:disable */
/* eslint-disable */

export interface ExpenserItem {
    done: boolean;
    id: number;
    name: string;
    value: number;
}

export interface UpdateExpenserItemDoneStatusDto {
    isDone: boolean;
}

export interface UpsertExpenserBudgetDto {
    value: number;
}

export interface UpsertExpenserItemDto {
    name: string;
    value: number;
}
