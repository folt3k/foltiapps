/* tslint:disable */
/* eslint-disable */

export interface ExpenserItem {
    done: boolean;
    id: number;
    name: string;
    value: number;
}

export interface MoveTodoTaskDto {
    index: number;
    sectionId: number;
}

export interface ShoppingListItem {
    category: ShoppingCategory;
    done: boolean;
    id: number;
    name: string;
}

export interface TodoBoardDto {
    sections: TodoSection[];
    tasks: TodoTask[];
}

export interface TodoSection {
    id: number;
    name: string;
}

export interface TodoTask {
    done: boolean;
    id: number;
    name: string;
    position: number;
    sectionId: number;
}

export interface UpdateExpenserItemDoneStatusDto {
    isDone: boolean;
}

export interface UpdateShoppingListItemDoneStatusDto {
    isDone: boolean;
}

export interface UpdateTodoTaskDoneStatusDto {
    isDone: boolean;
}

export interface UpsertExpenserBudgetDto {
    value: number;
}

export interface UpsertExpenserItemDto {
    name: string;
    value: number;
}

export interface UpsertShoppingListItemDto {
    name: string;
}

export interface UpsertTodoSectionDto {
    name: string;
}

export interface UpsertTodoTaskDto {
    name: string;
}

export enum ShoppingCategory {
    BREAD = "BREAD",
    VEGETABLES_FRUITS = "VEGETABLES_FRUITS",
    SWEETS = "SWEETS",
    NUTS = "NUTS",
    DAIRY = "DAIRY",
    MEAT = "MEAT",
    BULK = "BULK",
    DRINKS = "DRINKS",
    CHEMICALS = "CHEMICALS",
    SPICES_LIQUIDS = "SPICES_LIQUIDS",
    OTHER = "OTHER",
}
