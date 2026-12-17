
import { useState } from "react";

function Reports() {

    let [records, setRecords] = useState([]);
    let [reportName, setReportName] = useState("");

    let reports = {
        equi: "Equi Join",
        theta: "Theta Join",
        natural: "Natural Join",
        left: "Left Outer Join",
        right: "Right Outer Join",
        full: "Full Outer Join",
        self: "Self Join",
        grouping: "Group By and Having",
        subquery: "Customers Without Orders",
        bestsellers: "Best Selling Products"
    };

    async function showReport(name) {

        try {
            let response = await fetch(
                "http://localhost:3000/reports/" + name
            );

            let data = await response.json();

            if (response.ok) {
                setRecords(data);
                setReportName(reports[name]);
            }
            else {
                alert(data.message);
            }
        }
        catch (error) {
            alert(error.message);
        }
    }

    return (
        <div className="admin">

            <h2>SQL Reports</h2>

            <p>Select a report to view its result.</p>

            <div className="admin-menu">

                {Object.keys(reports).map(name => (

                    <button
                        key={name}
                        onClick={() => showReport(name)}>

                        {reports[name]}

                    </button>

                ))}

            </div>

            <h3>{reportName}</h3>

            {records.length > 0 && (

                <div className="table-container">

                    <table>

                        <thead>
                            <tr>
                                {Object.keys(records[0]).map(col => (
                                    <th key={col}>{col}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>

                            {records.map((record, index) => (

                                <tr key={index}>

                                    {Object.values(record).map((value, i) => (

                                        <td key={i}>
                                            {value === null
                                                ? "NULL" : String(value)}
                                        </td>

                                    ))}

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

            {reportName !== "" && records.length === 0 &&
                <p>No records found.</p>
            }

        </div>
    );
}

export default Reports;
