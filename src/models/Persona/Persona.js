const pool = require('../../config/db').pool;
class Persona {

    static async getByEmail(perCorreo) {
        const result = await pool.query('SELECT * FROM persona WHERE percorreo = $1', [perCorreo]);
        return result.rows[0];
    }
    
    
    static async updatePassword(userid, nuevaContrasena) {
        const result = await pool.query(
          'UPDATE usuario SET userpassword = $1 WHERE userid = $2 RETURNING *',
          [nuevaContrasena, userid]
        );
        return result.rows[0];
    }

    static async getAllPersonas() {
        try {
            const { rows } = await pool.query('SELECT * FROM persona');
        return rows;
        } catch (error) {
            throw error;
        }
    }


    static async postPersona(personaData) {
        console.log('Datos recibidos en el modelo:', personaData); // Depuración
    
        const {
        percedula,
        userid,
        percorreo,
        pernombre,
        perapellido,
        peredad,
        perdireccion,
        pertelefono,
        per_estado=true,
        } = personaData;
    
        // Validar que los campos obligatorios no estén vacíos
        if (!percedula || !userid || !percorreo || !pernombre || !perapellido || !peredad || !perdireccion || !pertelefono || per_estado === undefined) {
        throw new Error('Todos los campos son obligatorios');
        }
    
        try {
        const query = `
            INSERT INTO persona (
            percedula, userid, percorreo, pernombre, perapellido, peredad, perdireccion, pertelefono, per_estado
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *;
        `;
        const values = [
            percedula,
            userid,
            percorreo,
            pernombre,
            perapellido,
            peredad,
            perdireccion,
            pertelefono,
            per_estado,
        ];
    
        const { rows } = await pool.query(query, values);
        return rows[0]; // Devuelve la persona registrada
        } catch (error) {
        throw error;
        }
    }


  
    static async deleteLogicoPersona(percedula)  {
            try {
            const query = `
                UPDATE persona
                SET per_estado = false
                WHERE percedula = $1
                RETURNING *;
            `;
            const values = [percedula];
        
            const { rows } = await pool.query(query, values);
            return rows[0]; // Devuelve la persona marcada como eliminada
            } catch (error) {
            throw error;
            }
    }
    
 }



module.exports = Persona;
