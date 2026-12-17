let sql = require("mssql/msnodesqlv8");
let config = require("./config.json");

let connection = sql.connect(config);

module.exports = connection;
