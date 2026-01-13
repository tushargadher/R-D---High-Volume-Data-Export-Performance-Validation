import express from "express";
import pool from "./db.js";
import ExcelJS from 'exceljs';
const app = express();

app.use(express.json())

app.get('/export-excel', async (req, res) => {
    console.time('ExcelGeneration');

    res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
        'Content-Disposition',
        'attachment; filename=employees.xlsx'
    );

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        stream: res,
        useStyles: false,
        useSharedStrings: false,
    });

    const sheet = workbook.addWorksheet('Employees');

    // Generate column definitions for all 250 fields
    const columns = [
        { header: 'ID', key: 'id', width: 10 },
        { header: 'First Name', key: 'first_name', width: 15 },
        { header: 'Last Name', key: 'last_name', width: 15 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'Department', key: 'department', width: 15 },
        { header: 'Designation', key: 'designation', width: 20 },
        { header: 'Salary', key: 'salary', width: 12 },
        { header: 'Joining Date', key: 'joining_date', width: 15 },
        { header: 'Status', key: 'status', width: 10 },
        { header: 'Created At', key: 'created_at', width: 20 }
    ];
    // Add col_1 through col_239 dynamically
    for (let i = 1; i <= 239; i++) {
        columns.push({
            header: `Col ${i}`,
            key: `col_${i}`,
            width: 15
        });
    }
    sheet.columns = columns;


    // Build the SELECT query with all fields
    const fieldsList = [
        'id', 'first_name', 'last_name', 'email', 'phone',
        'department', 'designation', 'salary', 'joining_date',
        'status', 'created_at'
    ];

    // Add col_1 through col_239
    for (let i = 1; i <= 239; i++) {
        fieldsList.push(`col_${i}`);
    }
    const selectFields = fieldsList.join(', ');

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // A cursor is like a pointer to rows in the database.
        await client.query(`
            DECLARE emp_cursor CURSOR FOR
            SELECT ${selectFields}
            FROM employees
            ORDER BY id;
        `);

        while (true) {
            const { rows } = await client.query('FETCH 1000 FROM emp_cursor');
            if (rows.length === 0) break;

            for (const row of rows) {
                sheet.addRow(row).commit();
            }
        }

        await client.query('CLOSE emp_cursor');
        await client.query('COMMIT');

        //What .commit() does
        //Writes the row immediately to the output stream
        await workbook.commit();
        console.timeEnd('ExcelGeneration');

    } catch (error) {
        console.error(error);

        // Important: rollback if cursor fails
        await client.query('ROLLBACK');

        if (!res.headersSent) {
            res.status(500).send('Error generating Excel');
        }
    } finally {
        client.release();
    }
});

app.listen(3100);