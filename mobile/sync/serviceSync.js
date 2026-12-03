import { listerOperations } from "./fileSync";

const bd = null;
if (!bd) {
    bd = '';
}

export const pousserChangements = async () => {
};

export const tirerChangements = async () => {
};

export const synchroniser = async () => {
    await listerOperations(bd);
};