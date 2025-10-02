console.clear();
require("dotenv").config();
const {
	AccountId,
	PrivateKey,
	Client,
	FileCreateTransaction,
	ContractCreateTransaction,
	ContractExecuteTransaction,
	ContractCallQuery,
	ContractFunctionParameters,
	Hbar,
} = require("@hashgraph/sdk");
const fs = require("fs");

// Configure accounts and client
const operatorId = AccountId.fromString(process.env.OPERATOR_ID);
const operatorKey = PrivateKey.fromStringECDSA(process.env.OPERATOR_PRIVATE_KEY);

const client = Client.forTestnet().setOperator(operatorId, operatorKey);
async function main() {
	// Import the compiled contract bytecode
    const contractBytecode = fs.readFileSync("LookupContract_sol_LookupContract.bin");

	// Create a file on Hedera and store the bytecode
    const fileCreateTx = new FileCreateTransaction()
        .setContents(contractBytecode)
        .setKeys([operatorKey])
        .setMaxTransactionFee(new Hbar(1))
        .freezeWith(client);

    const fileCreateSign = await fileCreateTx.sign(operatorKey);
    const fileCreateSubmit = await fileCreateSign.execute(client);
    const fileCreateReceipt = await fileCreateSubmit.getReceipt(client);
    const bytecodeFileId = fileCreateReceipt.fileId;

    console.log(`the bytecode file ID is: ${bytecodeFileId} \n`);
    
	// Instantiate the smart contract
    const contractInstantiate = new ContractCreateTransaction()
        .setBytecodeFileId(bytecodeFileId)
        .setGas(3000000) // Increased gas limit
        .setConstructorParameters(new ContractFunctionParameters().addString("Reemooz").addUint256(777777777));
    const contractInstantiateSubmit = await contractInstantiate.execute(client);
    const contractInstantiateReceipt = await contractInstantiateSubmit.getReceipt(client);
    const contractId = contractInstantiateReceipt.contractId;

    const contractAddress = contractId.toEvmAddress();
    console.log(`the smart contract id :${contractId}\n`);
    console.log(`the smart contract id in solidity (evm) format :${contractAddress}\n`);
    
	// Query the contract to check changes in state variable
    const contractQueryTx = new ContractCallQuery()
        .setContractId(contractId)
        .setGas(100000)
        .setFunction("getMobileNumber", new ContractFunctionParameters().addString("Reemooz"))
        .setMaxQueryPayment(new Hbar(0.05));
    const contractQuerySubmit = await contractQueryTx.execute(client);
    const contractQueryResult = contractQuerySubmit.getUint256(0);
    console.log(`the phone number is = ${contractQueryResult}\n`);
    
	// Call contract function to update the state variable
    const contractExecuteTransaction = new ContractExecuteTransaction()
        .setContractId(contractId)
        .setGas(1000000)
        .setFunction("setMobileNumber", new ContractFunctionParameters().addString("lulu").addUint256(79999999))
        .setMaxTransactionFee(new Hbar(0.75));
    const contractExecuteSubmit = await contractExecuteTransaction.execute(client);
    const contractExecuteRecipet = await contractExecuteSubmit.getReceipt(client);
    console.log(`the receipt status: ${contractExecuteRecipet.status} \n`);
    
    // Query the contract to check changes in state variable
    const contractQueryTxNew = new ContractCallQuery()
        .setContractId(contractId)
        .setGas(100000)
        .setFunction("getMobileNumber", new ContractFunctionParameters().addString("lulu"))
        .setMaxQueryPayment(new Hbar(0.05));
    const contractQuerySubmitNew = await contractQueryTxNew.execute(client);
    const contractQueryResultNew = contractQuerySubmitNew.getUint256(0);
    console.log(`the phone number is = ${contractQueryResultNew}\n`);
}
main();